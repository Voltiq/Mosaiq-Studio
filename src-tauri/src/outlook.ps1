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
#   mode: "sync" | "remove" | "read" | "stores", folderName,
#   storeId (the account / data file, empty for the default one),
#   layout: "own" | "groups-main" | "main", categories (one per list, in its colour),
#   contacts: [ { key, name, email, categories } ],
#   groups: [ { key, name, body, hash, category, color, wait, members: [ { name, email } ] } ] }
# A list with no members, or one still changing ("wait"), gets no new group yet: the new Outlook keeps
# showing the first version of a group it saw for a while, so a group is only made once it is complete.
# A group that is already there is always kept up to date.
# Output: a UTF-8 JSON file with what was done, or the error. "read" leaves everything as it is and
# returns every other contact group in Outlook: groups: [ { id, name, source, members: [ { name, email } ] } ].
#
# Plain ASCII only in this file: PowerShell reads curly quotes as string delimiters.

param(
    [Parameter(Mandatory = $true)][string]$InputPath,
    [Parameter(Mandatory = $true)][string]$OutputPath
)

$ErrorActionPreference = 'Stop'
$result = [ordered]@{ ok = $true; waiting = 0; error = $null; created = 0; updated = 0; removed = 0; unchanged = 0; parts = 0; contacts = 0; skipped = @(); groups = @(); stores = @(); moved = 0 }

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

# True if every item in the folder (and its subfolders) was made by this script.
function Test-OnlyOurs($f) {
    foreach ($it in @($f.Items)) {
        if (-not ((Get-Prop $it 'MosaiqId') -or (Get-Prop $it 'MosaiqContact'))) { return $false }
    }
    foreach ($s in @($f.Folders)) { if (-not (Test-OnlyOurs $s)) { return $false } }
    return $true
}

# Copies of the Mosaiq Studio folder in Deleted Items ("Mosaiq Studio", "Mosaiq Studio (2)", ...), left by
# earlier versions when the lists were removed or moved to another account. Exchange keeps searching them:
# the new Outlook and Teams then suggest every list several times, opening as empty contact lists. Those
# holding only what this script made go for good; one with anything else in it is left alone.
function Clear-Leftovers($deleted, $name) {
    $pattern = '^' + [regex]::Escape($name) + '( \(\d+\))?$'
    foreach ($f in @($deleted.Folders)) {
        try {
            if ($f.Name -match $pattern -and (Test-OnlyOurs $f)) { $f.Delete() }
        } catch { }
    }
    # Single groups and contacts of ours there, too.
    foreach ($prop in @('MosaiqId', 'MosaiqContact')) {
        try {
            $filter = '@SQL="http://schemas.microsoft.com/mapi/string/{00020329-0000-0000-C000-000000000046}/' + $prop + '/0x0000001F" IS NOT NULL'
            foreach ($it in @($deleted.Items.Restrict($filter))) { try { $it.Delete() } catch { } }
        } catch { }
    }
}

# ----- Contacts -----

function Set-Contact($c, $name, $email, $categories, $w) {
    $display = if ($name) { "$name ($email)" } else { $email }
    $changed = $false
    if ($null -ne $w) {
        if ([string]$c.CompanyName -ne [string]$w.company) { $c.CompanyName = [string]$w.company; $changed = $true }
        if ([string]$c.Department -ne [string]$w.department) { $c.Department = [string]$w.department; $changed = $true }
        if ([string]$c.BusinessTelephoneNumber -ne [string]$w.phone) { $c.BusinessTelephoneNumber = [string]$w.phone; $changed = $true }
        if (([string]$c.Body).TrimEnd() -ne ([string]$w.notes).TrimEnd()) { $c.Body = [string]$w.notes; $changed = $true }
    }
    if ([string]$c.Categories -ne $categories) { $c.Categories = $categories; $changed = $true }
    if ($c.FullName -ne $name) { $c.FullName = $name; $changed = $true }
    if (-not $name -and $c.FileAs -ne $email) { $c.FileAs = $email; $changed = $true }
    if ($c.Email1Address -ne $email) { $c.Email1Address = $email; $changed = $true }
    if ($c.Email1AddressType -ne 'SMTP') { $c.Email1AddressType = 'SMTP'; $changed = $true }
    if ($c.Email1DisplayName -ne $display) { $c.Email1DisplayName = $display; $changed = $true }
    return $changed
}

# Makes the people folder's contacts match the people in the lists. Someone the folder already has as a
# contact of your own (in the main Contacts folder) is used as they are, not added twice. Returns our
# contacts no list holds any more, to be removed after the groups no longer point at them.
function Sync-Contacts($wanted, $have, $own) {
    $keep = @{}
    foreach ($w in $wanted) {
        $c = $have[$w.key]
        $addr = $w.email.ToLowerInvariant()
        # Your own contact has this address: groups point at it, and ours (if any) goes.
        if ($own.ContainsKey($addr)) {
            if ($null -ne $c) { $script:rebind[$addr] = $true }
            continue
        }
        $keep[$w.key] = $true
        $isNew = $null -eq $c
        if ($isNew) {
            $script:rebind[$addr] = $true
            $c = $script:peopleFolder.Items.Add('IPM.Contact')
            Set-Prop $c 'MosaiqContact' $w.key
        }
        $cats = if ($script:useCategories) { (@($w.categories) | Where-Object { $_ }) -join $script:catSeparator } else { '' }
        if ((Set-Contact $c $w.name $w.email $cats $w) -or $isNew) {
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
            if ($f -and $f.EntryID -eq $script:peopleFolder.EntryID) { $list = $a; break }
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
function Fill-Part($dl, $name, $body, $key, $hash, $index, $count, $members, $isNew, $category) {
    $mail = New-Recipients $members
    try {
        $dl.DLName = $name
        $dl.Body = $body
        $dl.Categories = $category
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
                    $dl = $script:groupFolder.Items.Add('IPM.DistList')
                    $isNew = $true
                    $made.Add($dl)
                    if ($i -lt $parts.Count -and $null -ne $parts[$i]) {
                        $script:replaced += , $parts[$i]
                        $parts[$i] = $null
                    }
                }
                $category = if ($script:useCategories -and $g.category) { [string]$g.category } else { '' }
                Fill-Part $dl $name $g.body $g.key $g.hash ($i + 1) $chunks.Count $chunks[$i] $isNew $category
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

# ----- Where things go -----

# The contacts folder of the chosen account (data file), or of the default one.
function Get-ContactsFolder($storeId) {
    if ($storeId) {
        foreach ($st in $script:ns.Stores) {
            if ($st.StoreID -eq $storeId) {
                return @($st.GetDefaultFolder(10), $st.GetDefaultFolder(3)) # contacts, deleted items
            }
        }
        throw "The Outlook account chosen in Mosaiq Studio is no longer there. Choose another under Mail apps."
    }
    return @($script:ns.GetDefaultFolder(10), $script:ns.GetDefaultFolder(3))
}

# Every account and data file with a contacts folder, for the choice in Mosaiq Studio.
function Read-Stores {
    $out = [System.Collections.Generic.List[object]]::new()
    $defaultId = ''
    try { $defaultId = $script:ns.DefaultStore.StoreID } catch { }
    # The mailboxes of the accounts set up in Outlook (not shared mailboxes or extra data files).
    $accounts = @{}
    foreach ($a in $script:ns.Accounts) {
        try { $accounts[[string]$a.DeliveryStore.StoreID] = $true } catch { }
    }
    foreach ($st in $script:ns.Stores) {
        try {
            $f = $st.GetDefaultFolder(10)
            if ($null -eq $f) { continue }
            $id = [string]$st.StoreID
            $out.Add([ordered]@{ id = $id; name = [string]$st.DisplayName; isDefault = ($id -eq $defaultId); exchange = ($st.ExchangeStoreType -ne 3); account = $accounts.ContainsKey($id) })
        } catch { }
    }
    return , $out.ToArray()
}

# Our items in a folder: groups by list id (parts kept together), contacts by contact id.
function Find-Ours($f, $groups, $people) {
    if ($null -eq $f) { return }
    $items = @()
    foreach ($it in $f.Items) { $items += $it }
    foreach ($it in $items) {
        if ($it.Class -eq 69) { # olDistributionList
            $key = Get-Prop $it 'MosaiqId'
            if (-not $key) { continue }
            if (-not $groups.ContainsKey($key)) { $groups[$key] = [System.Collections.Generic.List[object]]::new() }
            $groups[$key].Add($it)
        } elseif ($it.Class -eq 40) { # olContact
            $key = Get-Prop $it 'MosaiqContact'
            if ($key) { $people[$key] = $it }
        }
    }
}

# Outlook's master list of categories: one per list, in the list's colour. A category that is already
# there (one of your own, or made before) keeps its colour.
function Ensure-Categories($groups) {
    foreach ($g in $groups) {
        if (-not $g.category) { continue }
        $found = $null
        foreach ($c in $script:ns.Categories) { if ($c.Name -eq $g.category) { $found = $c; break } }
        if (-not $found) { try { [void]$script:ns.Categories.Add([string]$g.category, [int]$g.color) } catch { } }
    }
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

    if ($job.mode -eq 'read') {
        $result.groups = Read-Groups
        Finish
    }
    if ($job.mode -eq 'stores') {
        $result.stores = Read-Stores
        Finish
    }

    $pair = Get-ContactsFolder ([string]$job.storeId)
    $contactsFolder = $pair[0]
    $script:deletedItems = $pair[1]
    $sub = $null
    foreach ($f in $contactsFolder.Folders) {
        if ($f.Name -eq $job.folderName) { $sub = $f; break }
    }

    if ($job.mode -eq 'remove') {
        # Our groups and contacts, wherever they are, gone for good: a copy left in Deleted Items would
        # keep being suggested by the new Outlook and Teams. The Mosaiq Studio folder goes once it is empty
        # (it stays if you put something of your own in it).
        $groups = @{}; $people = @{}
        Find-Ours $contactsFolder $groups $people
        Find-Ours $sub $groups $people
        foreach ($key in @($groups.Keys)) { foreach ($p in $groups[$key]) { Remove-Group $p $key }; $result.removed++ }
        foreach ($key in @($people.Keys)) { Remove-ForGood $people[$key] 'MosaiqContact' $key 'IPM.Contact' }
        if ($sub -and $sub.Items.Count -eq 0 -and $sub.Folders.Count -eq 0) { try { $sub.Delete() } catch { } }
        Clear-Leftovers $script:deletedItems $job.folderName
        Finish
    }

    # Where groups and people go: "own" (both in the Mosaiq Studio folder), "groups-main" (groups in
    # Contacts, people in the Mosaiq Studio folder) or "main" (both in Contacts).
    $layout = [string]$job.layout
    if (-not $layout) { $layout = 'own' }
    if ($layout -ne 'main' -and -not $sub) { $sub = $contactsFolder.Folders.Add($job.folderName, 10) }
    $script:groupFolder = if ($layout -eq 'own') { $sub } else { $contactsFolder }
    $script:peopleFolder = if ($layout -eq 'main') { $contactsFolder } else { $sub }
    try { if ($sub) { $sub.ShowAsOutlookAB = $true } } catch { }
    $script:useCategories = [bool]$job.categories
    $script:catSeparator = (Get-Culture).TextInfo.ListSeparator + ' '
    if ($script:useCategories) { Ensure-Categories @($job.groups) }

    # What is there now, in either place: after a change of layout, items are moved where they now
    # belong (the same items, so Outlook's search doesn't fill up with deleted copies).
    $existing = @{}
    $people = @{}
    Find-Ours $contactsFolder $existing $people
    Find-Ours $sub $existing $people
    $moved = $false
    foreach ($key in @($existing.Keys)) {
        foreach ($p in @($existing[$key])) {
            if ($p.Parent.EntryID -ne $script:groupFolder.EntryID) { [void]$p.Move($script:groupFolder); $moved = $true; $result.moved++ }
        }
    }
    foreach ($key in @($people.Keys)) {
        if ($people[$key].Parent.EntryID -ne $script:peopleFolder.EntryID) { [void]$people[$key].Move($script:peopleFolder); $moved = $true; $result.moved++ }
    }
    # A moved contact has a new id: every group is written again so its members point at the right place.
    $script:rebindAll = $moved
    if ($moved) {
        $existing = @{}
        $people = @{}
        Find-Ours $script:groupFolder $existing $people
        if ($script:peopleFolder.EntryID -ne $script:groupFolder.EntryID) { Find-Ours $script:peopleFolder $existing $people }
    }
    # The Mosaiq Studio folder isn't needed when everything is in Contacts: it goes once it's empty.
    if ($layout -eq 'main' -and $sub -and $sub.Items.Count -eq 0) {
        try { $sub.Delete() } catch { }
    }
    # Mosaiq Studio folders in Deleted Items (from the line above, or left by earlier versions) go for good.
    Clear-Leftovers $script:deletedItems $job.folderName

    # Contacts of your own in the people folder, by address: used instead of adding the same person again.
    $own = @{}
    if ($layout -eq 'main') {
        foreach ($c in @($contactsFolder.Items.Restrict("[MessageClass] = 'IPM.Contact'"))) {
            if (-not (Get-Prop $c 'MosaiqContact')) {
                foreach ($addr in @($c.Email1Address, $c.Email2Address, $c.Email3Address)) { if ($addr -and $addr -match '@') { $own[$addr.ToLowerInvariant()] = $true } }
            }
        }
    }

    $script:rebind = @{}
    $goneContacts = Sync-Contacts @($job.contacts) $people $own
    $script:entries = Get-Entries

    $wanted = @{}
    foreach ($g in $job.groups) {
        $wanted[$g.key] = $true
        $parts = $existing[$g.key]
        if ($null -eq $parts) { $parts = [System.Collections.Generic.List[object]]::new() }
        # Not in Outlook yet: made only once it has members and has stopped changing.
        if ($parts.Count -eq 0) {
            if (@($g.members).Count -eq 0) { continue }
            if ($g.wait) {
                $result.waiting++
                continue
            }
        }
        $sorted = [System.Collections.Generic.List[object]]::new()
        foreach ($p in ($parts | Sort-Object { [int](Get-Prop $_ 'MosaiqPart') })) { $sorted.Add($p) }
        $same = $sorted.Count -gt 0
        foreach ($p in $sorted) {
            if ((Get-Prop $p 'MosaiqHash') -ne $g.hash -or [int](Get-Prop $p 'MosaiqParts') -ne $sorted.Count) { $same = $false }
        }
        # Contacts moved, added or swapped for your own: the group is written again to point at them.
        if ($same -and ($script:rebindAll -or @($g.members | Where-Object { $script:rebind.ContainsKey($_.email.ToLowerInvariant()) }).Count -gt 0)) { $same = $false }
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
