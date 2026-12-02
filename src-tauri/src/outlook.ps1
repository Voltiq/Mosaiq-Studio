# Mosaiq Studio to Outlook (classic, Windows), through Outlook's own object model.
#
# Everything lives in the contacts folder "Mosaiq Studio", which Outlook shows
# as an address book; nothing outside it is touched:
#
# - one contact per person in any list (so the new Outlook and Outlook on the
#   web list them under People), and
# - one contact group per list, whose members point at those contacts.
#
# Contacts and groups carry their id from Mosaiq Studio (MosaiqContact,
# MosaiqId) and are updated where they are, never replaced: a replaced group
# stays in Exchange's search for hours, and the new Outlook keeps suggesting
# it, opening as an empty contact list. Groups also carry a hash of their
# contents, so unchanged lists are skipped. A list too large for one contact
# group is split into parts ("Name (1/3)"), trying smaller parts until Outlook
# accepts them.
#
# Input: a UTF-8 JSON file {
#   mode: "sync" | "remove" | "read", folderName,
#   contacts: [ { key, name, email } ],
#   groups: [ { key, name, body, hash, members: [ { name, email } ] } ] }
# Output: a UTF-8 JSON file with what was done, or the error. "read" leaves everything as it is and
# returns every other contact group in Outlook: groups: [ { id, name, source, members: [ { name, email } ] } ].
#
# Plain ASCII only in this file: PowerShell reads curly quotes as string delimiters.

param(
    [Parameter(Mandatory = $true)][string]$InputPath,
    [Parameter(Mandatory = $true)][string]$OutputPath
)

$ErrorActionPreference = 'Stop'
$result = [ordered]@{ ok = $true; error = $null; created = 0; updated = 0; removed = 0; unchanged = 0; parts = 0; contacts = 0; skipped = @(); groups = @() }

function Finish {
    $json = $result | ConvertTo-Json -Compress -Depth 8
    [IO.File]::WriteAllText($OutputPath, $json, (New-Object Text.UTF8Encoding $false))
    exit 0
}

function Get-Prop($item, $name) {
    $p = $item.UserProperties.Find($name)
    if ($p) { return [string]$p.Value }
    return $null
}

function Set-Prop($item, $name, $value) {
    $p = $item.UserProperties.Find($name)
    if (-not $p) { $p = $item.UserProperties.Add($name, 1) } # olText
    $p.Value = [string]$value
}

# An item this script made, gone for good: deleted (to Deleted Items), then found there by
# its id and deleted again, so nothing piles up. Only items of `$class` carrying `$prop` =
# `$key` are touched. (Move can't be used to reach the deleted copy: on Exchange mailboxes it
# hands back an empty draft instead.)
function Remove-ForGood($item, $prop, $key, $class) {
    try { $item.Delete() } catch { return }
    try {
        $filter = '@SQL="http://schemas.microsoft.com/mapi/string/{00020329-0000-0000-C000-000000000046}/' + $prop + '/0x0000001F" = ''' + ($key -replace "'", "''") + ''''
        foreach ($it in @($script:deletedItems.Items.Restrict($filter))) {
            if ($it.MessageClass -eq $class) { $it.Delete() }
        }
    } catch { }
}

function Remove-Group($item, $key) { Remove-ForGood $item 'MosaiqId' $key 'IPM.DistList' }

# ----- Contacts -----

function Set-Contact($c, $name, $email) {
    $display = if ($name) { "$name ($email)" } else { $email }
    $changed = $false
    if ($c.FullName -ne $name) { $c.FullName = $name; $changed = $true }
    if (-not $name -and $c.FileAs -ne $email) { $c.FileAs = $email; $changed = $true }
    if ($c.Email1Address -ne $email) { $c.Email1Address = $email; $changed = $true }
    if ($c.Email1AddressType -ne 'SMTP') { $c.Email1AddressType = 'SMTP'; $changed = $true }
    if ($c.Email1DisplayName -ne $display) { $c.Email1DisplayName = $display; $changed = $true }
    return $changed
}

# Makes the folder's contacts match the people in the lists. Returns our contacts no list holds any more,
# to be removed after the groups no longer point at them.
function Sync-Contacts($wanted, $have) {
    $keep = @{}
    foreach ($w in $wanted) {
        $keep[$w.key] = $true
        $c = $have[$w.key]
        $isNew = $null -eq $c
        if ($isNew) {
            $c = $script:folder.Items.Add('IPM.Contact')
            Set-Prop $c 'MosaiqContact' $w.key
        }
        if ((Set-Contact $c $w.name $w.email) -or $isNew) {
            $c.Save()
            $script:result.contacts++
        }
    }
    $gone = @()
    foreach ($key in @($have.Keys)) {
        if (-not $keep.ContainsKey($key)) { $gone += , @($key, $have[$key]) }
    }
    return , $gone
}

# The folder's address book entries for our contacts, by address (lower case): group members point at these.
function Get-Entries {
    $map = @{}
    $list = $null
    foreach ($a in $script:ns.AddressLists) {
        try {
            $f = $a.GetContactsFolder()
            if ($f -and $f.EntryID -eq $script:folder.EntryID) { $list = $a; break }
        } catch { }
    }
    if (-not $list) { return $map }
    foreach ($e in $list.AddressEntries) {
        if ($e.AddressEntryUserType -eq 10 -and $e.Address) { $map[$e.Address.ToLowerInvariant()] = $e } # olOutlookContactAddressEntry
    }
    return $map
}

# ----- Groups -----

# Recipients for the members: bound to the person's contact where there is one, otherwise the address
# itself. Addresses Outlook can't take are left out and reported.
function New-Recipients($members) {
    $mail = $script:ol.CreateItem(0) # olMailItem, never saved
    foreach ($m in $members) {
        $entry = $script:entries[$m.email.ToLowerInvariant()]
        if ($entry) {
            $r = $mail.Recipients.Add($m.email)
            $r.AddressEntry = $entry
            continue
        }
        $r = $mail.Recipients.Add($m.email)
        if (-not $r.Resolve()) {
            $r.Delete()
            $script:result.skipped += $m.email
        }
    }
    return $mail
}

# Empties a group in place (saved together with the new members). The members are collected first:
# MemberCount and GetMember keep showing the old members until the group is saved and opened again,
# so removing "member 1 until none are left" never ends.
function Clear-Members($dl) {
    $old = @()
    for ($i = 1; $i -le $dl.MemberCount; $i++) {
        $m = $dl.GetMember($i)
        if ($m) { $old += $m }
    }
    foreach ($m in $old) { $dl.RemoveMember($m) }
}

# Fills a group (new, or emptied) and saves it. For a new group, throws if Outlook didn't take every
# member (its count is only right for a group that was never saved before).
function Fill-Part($dl, $name, $body, $key, $hash, $index, $count, $members, $isNew) {
    $mail = New-Recipients $members
    try {
        $dl.DLName = $name
        $dl.Body = $body
        Set-Prop $dl 'MosaiqId' $key
        Set-Prop $dl 'MosaiqHash' $hash
        Set-Prop $dl 'MosaiqPart' $index
        Set-Prop $dl 'MosaiqParts' $count
        $want = $mail.Recipients.Count
        if ($want -gt 0) { $dl.AddMembers($mail.Recipients) }
        $dl.Save()
        if ($isNew -and $dl.MemberCount -lt $want) { throw "Outlook kept only $($dl.MemberCount) of $want addresses" }
    } finally {
        $mail.Close(1) # olDiscard
    }
}

# Writes a list as one contact group, or in parts if it is too large for one. Existing groups of the list
# are emptied and filled again where they are; only one Outlook won't empty is replaced.
function Write-List($g, $parts) {
    $total = @($g.members).Count
    $sizes = @($total, 500, 250, 100, 50) | Where-Object { $_ -gt 0 -and $_ -le [math]::Max($total, 1) } | Sort-Object -Descending -Unique
    if (-not $sizes) { $sizes = @(1) }
    $lastError = $null
    foreach ($size in $sizes) {
        $chunks = [System.Collections.Generic.List[object]]::new()
        if ($total -eq 0) {
            $chunks.Add(@())
        } else {
            for ($i = 0; $i -lt $total; $i += $size) { $chunks.Add(@($g.members[$i..([math]::Min($i + $size, $total) - 1)])) }
        }
        $made = [System.Collections.Generic.List[object]]::new()
        try {
            for ($i = 0; $i -lt $chunks.Count; $i++) {
                $name = if ($chunks.Count -eq 1) { $g.name } else { "$($g.name) ($($i + 1)/$($chunks.Count))" }
                $dl = $null
                $isNew = $false
                if ($i -lt $parts.Count -and $null -ne $parts[$i]) {
                    try {
                        Clear-Members $parts[$i]
                        $dl = $parts[$i]
                    } catch {
                        # A group Outlook won't empty: a new one takes its place, the old one goes below.
                        $dl = $null
                    }
                }
                if (-not $dl) {
                    $dl = $script:folder.Items.Add('IPM.DistList')
                    $isNew = $true
                    $made.Add($dl)
                    if ($i -lt $parts.Count -and $null -ne $parts[$i]) {
                        $script:replaced += , $parts[$i]
                        $parts[$i] = $null
                    }
                }
                Fill-Part $dl $name $g.body $g.key $g.hash ($i + 1) $chunks.Count $chunks[$i] $isNew
            }
            # Parts no longer needed, and the ones replaced above.
            for ($i = 0; $i -lt $parts.Count; $i++) {
                if ($null -eq $parts[$i]) { continue }
                if ($i -ge $chunks.Count) { Remove-Group $parts[$i] $g.key }
            }
            foreach ($old in $script:replaced) { Remove-Group $old $g.key }
            $script:result.parts += $chunks.Count
            return
        } catch {
            $lastError = $_.Exception.Message
            foreach ($p in $made) { if ($p.EntryID) { Remove-Group $p $g.key } }
        }
    }
    throw ('"' + $g.name + '": ' + $lastError)
}

# ----- Reading contact groups, to import them -----

# A member's SMTP address: Exchange users and lists by their primary address, contacts by their e-mail.
function Get-Smtp($entry) {
    try {
        switch ($entry.AddressEntryUserType) {
            0 { $u = $entry.GetExchangeUser(); if ($u -and $u.PrimarySmtpAddress) { return $u.PrimarySmtpAddress } }
            5 { $u = $entry.GetExchangeUser(); if ($u -and $u.PrimarySmtpAddress) { return $u.PrimarySmtpAddress } }
            1 { $d = $entry.GetExchangeDistributionList(); if ($d -and $d.PrimarySmtpAddress) { return $d.PrimarySmtpAddress } }
            10 { $c = $entry.GetContact(); if ($c -and $c.Email1Address) { return $c.Email1Address } }
        }
    } catch { }
    return [string]$entry.Address
}

# The people in a contact group. A group inside it is opened up (three levels deep at most): a
# personal group in Outlook's address book through its entries, and one Outlook only shows by
# name (GetMember gives it no address) through the group of that name found in the scan.
function Read-Members($dl, $depth, $out) {
    for ($i = 1; $i -le $dl.MemberCount; $i++) {
        $e = $null
        try { $e = $dl.GetMember($i).AddressEntry } catch { }
        if ($null -eq $e) { continue }
        Add-Entry $e $depth $out
    }
}

function Add-Entry($e, $depth, $out) {
    if ($e.AddressEntryUserType -eq 11 -and $depth -lt 3) { # olOutlookDistributionListAddressEntry
        $inner = $null
        try { $inner = $e.Members } catch { }
        if ($inner) {
            foreach ($x in $inner) { Add-Entry $x ($depth + 1) $out }
            return
        }
    }
    $name = [string]$e.Name
    $email = Get-Smtp $e
    if ($email -notmatch '@') {
        $nested = $script:groupsByName[$name.ToLowerInvariant()]
        if ($nested -and $depth -lt 3) { Read-Members $nested ($depth + 1) $out }
        return
    }
    # Outlook shows contacts as "Name (address)".
    if ($name.EndsWith("($email)")) { $name = $name.Substring(0, $name.Length - $email.Length - 2).Trim() }
    if ($name -eq $email) { $name = '' }
    $out.Add([ordered]@{ name = $name; email = $email })
}

# Every contact group in every contacts folder of every account, except those this script writes.
function Read-Groups {
    $found = [System.Collections.Generic.List[object]]::new()
    $walk = {
        param($f, $path, $depth)
        if ($depth -gt 8) { return }
        $isContacts = $false
        try { $isContacts = $f.DefaultItemType -eq 2 } catch { } # olContactItem
        if ($isContacts) {
            try { foreach ($dl in @($f.Items.Restrict("[MessageClass] = 'IPM.DistList'"))) { $found.Add(@($dl, $path)) } } catch { }
        }
        foreach ($sub in $f.Folders) { & $walk $sub "$path > $($sub.Name)" ($depth + 1) }
    }
    foreach ($store in $script:ns.Stores) {
        try {
            $root = $store.GetRootFolder()
            foreach ($top in $root.Folders) { & $walk $top "$($store.DisplayName) > $($top.Name)" 1 }
        } catch { }
    }
    $script:groupsByName = @{}
    foreach ($pair in $found) {
        $key = ([string]$pair[0].DLName).ToLowerInvariant()
        if (-not $script:groupsByName.ContainsKey($key)) { $script:groupsByName[$key] = $pair[0] }
    }
    $groups = [System.Collections.Generic.List[object]]::new()
    foreach ($pair in $found) {
        $dl = $pair[0]
        if (Get-Prop $dl 'MosaiqId') { continue }
        $members = [System.Collections.Generic.List[object]]::new()
        Read-Members $dl 0 $members
        $groups.Add([ordered]@{ id = [string]$dl.EntryID; name = [string]$dl.DLName; source = $pair[1]; members = @($members) })
    }
    return , $groups.ToArray()
}

# Outlook turns calls away while it is busy (starting up, a dialog open): RPC_E_CALL_REJECTED.
# This COM message filter makes every such call wait and try again, for up to a minute.
function Register-RetryFilter {
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

[ComImport, Guid("00000016-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IMosaiqMessageFilter {
    [PreserveSig] int HandleInComingCall(int callType, IntPtr caller, int tickCount, IntPtr interfaceInfo);
    [PreserveSig] int RetryRejectedCall(IntPtr callee, int tickCount, int rejectType);
    [PreserveSig] int MessagePending(IntPtr callee, int tickCount, int pendingType);
}

public class MosaiqRetryFilter : IMosaiqMessageFilter {
    [DllImport("ole32.dll")]
    static extern int CoRegisterMessageFilter(IMosaiqMessageFilter newFilter, out IMosaiqMessageFilter oldFilter);

    public static void Register() {
        IMosaiqMessageFilter old;
        CoRegisterMessageFilter(new MosaiqRetryFilter(), out old);
    }

    public int HandleInComingCall(int callType, IntPtr caller, int tickCount, IntPtr interfaceInfo) { return 0; }

    // 1 = rejected, 2 = retry later: wait 250 ms and try again, for up to 60 s.
    public int RetryRejectedCall(IntPtr callee, int tickCount, int rejectType) {
        return (rejectType == 1 || rejectType == 2) && tickCount < 60000 ? 250 : -1;
    }

    public int MessagePending(IntPtr callee, int tickCount, int pendingType) { return 2; }
}
'@
    [MosaiqRetryFilter]::Register()
}

# Starting Outlook can be turned away too while it is still loading: a few tries, two seconds apart.
function Start-Outlook {
    $lastError = $null
    for ($try = 1; $try -le 8; $try++) {
        try {
            return New-Object -ComObject Outlook.Application
        } catch {
            $lastError = $_.Exception.Message
            Start-Sleep -Seconds 2
        }
    }
    throw $lastError
}

try {
    $job = [IO.File]::ReadAllText($InputPath, [Text.Encoding]::UTF8) | ConvertFrom-Json
    try { Register-RetryFilter } catch { }
    try {
        $script:ol = Start-Outlook
    } catch {
        $result.ok = $false
        $result.error = "Outlook couldn't be started: $($_.Exception.Message)"
        Finish
    }
    $script:ns = $ol.GetNamespace('MAPI')
    $contactsFolder = $ns.GetDefaultFolder(10) # olFolderContacts
    $script:deletedItems = $ns.GetDefaultFolder(3) # olFolderDeletedItems
    $script:folder = $null
    foreach ($f in $contactsFolder.Folders) {
        if ($f.Name -eq $job.folderName) { $script:folder = $f; break }
    }

    if ($job.mode -eq 'read') {
        $result.groups = Read-Groups
        Finish
    }

    if ($job.mode -eq 'remove') {
        if ($folder) {
            $folder.Delete()
            $result.removed = 1
        }
        Finish
    }

    if (-not $folder) {
        $script:folder = $contactsFolder.Folders.Add($job.folderName, 10)
    }
    try { $folder.ShowAsOutlookAB = $true } catch { }

    # What is there now: our groups by list id (parts in order), our contacts by contact id.
    $existing = @{}
    $people = @{}
    $items = @()
    foreach ($it in $folder.Items) { $items += $it }
    foreach ($it in $items) {
        if ($it.Class -eq 69) { # olDistributionList
            $key = Get-Prop $it 'MosaiqId'
            if (-not $key) { continue }
            if (-not $existing.ContainsKey($key)) { $existing[$key] = [System.Collections.Generic.List[object]]::new() }
            $existing[$key].Add($it)
        } elseif ($it.Class -eq 40) { # olContact
            $key = Get-Prop $it 'MosaiqContact'
            if ($key) { $people[$key] = $it }
        }
    }

    $goneContacts = Sync-Contacts @($job.contacts) $people
    $script:entries = Get-Entries

    $wanted = @{}
    foreach ($g in $job.groups) {
        $wanted[$g.key] = $true
        $parts = $existing[$g.key]
        if ($null -eq $parts) { $parts = [System.Collections.Generic.List[object]]::new() }
        $sorted = [System.Collections.Generic.List[object]]::new()
        foreach ($p in ($parts | Sort-Object { [int](Get-Prop $_ 'MosaiqPart') })) { $sorted.Add($p) }
        $same = $sorted.Count -gt 0
        foreach ($p in $sorted) {
            if ((Get-Prop $p 'MosaiqHash') -ne $g.hash -or [int](Get-Prop $p 'MosaiqParts') -ne $sorted.Count) { $same = $false }
        }
        # Changed by hand in Outlook (renamed, members added or removed)? Then it is written again.
        if ($same -and $sorted.Count -eq 1 -and ($sorted[0].DLName -ne $g.name -or $sorted[0].MemberCount -ne @($g.members).Count)) { $same = $false }
        if ($same) {
            $result.unchanged++
            continue
        }
        try {
            $isNew = $sorted.Count -eq 0
            $script:replaced = @()
            Write-List $g $sorted
            if ($isNew) { $result.created++ } else { $result.updated++ }
        } catch {
            $result.ok = $false
            $result.error = $_.Exception.Message
        }
    }

    foreach ($key in @($existing.Keys)) {
        if ($wanted.ContainsKey($key)) { continue }
        foreach ($p in $existing[$key]) { Remove-Group $p $key }
        $result.removed++
    }

    # Contacts no list holds any more, now that no group points at them.
    foreach ($pair in $goneContacts) {
        Remove-ForGood $pair[1] 'MosaiqContact' $pair[0] 'IPM.Contact'
        $result.contacts++
    }
    Finish
} catch {
    $result.ok = $false
    $result.error = $_.Exception.Message
    Finish
}
