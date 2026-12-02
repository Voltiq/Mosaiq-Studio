# Mosaiq Studio to Outlook (classic, Windows), through Outlook's own object model.
#
# Every list becomes a contact group in the contacts folder "Mosaiq Studio",
# which Outlook shows as an address book. Groups carry the list's id and a
# hash of its contents, so only changed lists are written again, and groups
# of lists that no longer exist are deleted. Nothing outside that folder is
# touched. A list too large for one contact group is split into parts
# ("Name (1/3)"), trying smaller parts until Outlook accepts them.
#
# Input: a UTF-8 JSON file { mode: "sync" | "remove", folderName, groups: [ { key, name, body, hash, members: [ { name, email } ] } ] }
# Output: a UTF-8 JSON file with what was done, or the error.

param(
    [Parameter(Mandatory = $true)][string]$InputPath,
    [Parameter(Mandatory = $true)][string]$OutputPath
)

$ErrorActionPreference = 'Stop'
$result = [ordered]@{ ok = $true; error = $null; created = 0; updated = 0; removed = 0; unchanged = 0; parts = 0; skipped = @() }

function Finish {
    $json = $result | ConvertTo-Json -Compress -Depth 5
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

# Recipients for the members, resolved; addresses Outlook can't resolve are left out and reported.
function New-Recipients($members) {
    $mail = $script:ol.CreateItem(0) # olMailItem, never saved
    foreach ($m in $members) {
        if ($m.name) {
            $text = '"' + ($m.name -replace '"', "'") + '" <' + $m.email + '>'
        } else {
            $text = $m.email
        }
        [void]$mail.Recipients.Add($text)
    }
    if ($mail.Recipients.Count -gt 0 -and -not $mail.Recipients.ResolveAll()) {
        for ($i = $mail.Recipients.Count; $i -ge 1; $i--) {
            $r = $mail.Recipients.Item($i)
            if ($r.Resolved) { continue }
            $address = $members[$i - 1].email
            $r.Delete()
            $plain = $mail.Recipients.Add($address)
            if (-not $plain.Resolve()) {
                $plain.Delete()
                $script:result.skipped += $address
            }
        }
    }
    return $mail
}

# A contact group this script made, gone for good: deleted (to Deleted Items), then found
# there by its MosaiqId and deleted again, so updating a list leaves no copies behind.
# Only contact groups carrying that id are touched. (Groups are replaced rather than emptied
# because RemoveMember fails for addresses typed into a group; and Move can't be used to
# reach the deleted copy, as on Exchange mailboxes it hands back an empty draft instead.)
function Remove-ForGood($item, $key) {
    try { $item.Delete() } catch { return }
    try {
        $filter = '@SQL="http://schemas.microsoft.com/mapi/string/{00020329-0000-0000-C000-000000000046}/MosaiqId/0x0000001F" = ''' + ($key -replace "'", "''") + ''''
        foreach ($it in @($script:deletedItems.Items.Restrict($filter))) {
            if ($it.MessageClass -eq 'IPM.DistList') { $it.Delete() }
        }
    } catch { }
}

# A new contact group with these members, saved; throws (leaving nothing behind) if Outlook won't take them all.
function New-Part($name, $body, $key, $hash, $index, $count, $members) {
    $mail = New-Recipients $members
    $dl = $null
    try {
        $dl = $script:folder.Items.Add('IPM.DistList')
        $dl.DLName = $name
        $dl.Body = $body
        Set-Prop $dl 'MosaiqId' $key
        Set-Prop $dl 'MosaiqHash' $hash
        Set-Prop $dl 'MosaiqPart' $index
        Set-Prop $dl 'MosaiqParts' $count
        $want = $mail.Recipients.Count
        if ($want -gt 0) { $dl.AddMembers($mail.Recipients) }
        $dl.Save()
        if ($dl.MemberCount -lt $want) { throw "Outlook kept only $($dl.MemberCount) of $want addresses" }
        return $dl
    } catch {
        if ($dl) { Remove-ForGood $dl $key }
        throw
    } finally {
        $mail.Close(1) # olDiscard
    }
}

# Writes a list as one contact group, or in parts if it is too large for one. The old
# groups of the list are only removed once the new ones are complete.
function Write-List($g, $old) {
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
                $made.Add((New-Part $name $g.body $g.key $g.hash ($i + 1) $chunks.Count $chunks[$i]))
            }
            foreach ($p in $old) { Remove-ForGood $p $g.key }
            $script:result.parts += $chunks.Count
            return
        } catch {
            $lastError = $_.Exception.Message
            foreach ($p in $made) { Remove-ForGood $p $g.key }
        }
    }
    # Plain ASCII only in this script: PowerShell reads curly quotes as string delimiters.
    throw ('"' + $g.name + '": ' + $lastError)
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
    $ns = $ol.GetNamespace('MAPI')
    $contacts = $ns.GetDefaultFolder(10) # olFolderContacts
    $script:deletedItems = $ns.GetDefaultFolder(3) # olFolderDeletedItems
    $script:folder = $null
    foreach ($f in $contacts.Folders) {
        if ($f.Name -eq $job.folderName) { $script:folder = $f; break }
    }

    if ($job.mode -eq 'remove') {
        if ($folder) {
            $folder.Delete()
            $result.removed = 1
        }
        Finish
    }

    if (-not $folder) {
        $script:folder = $contacts.Folders.Add($job.folderName, 10)
    }
    try { $folder.ShowAsOutlookAB = $true } catch { }

    # Our groups already there, by list id, parts in order.
    $existing = @{}
    $items = @()
    foreach ($it in $folder.Items) { $items += $it }
    foreach ($it in $items) {
        if ($it.Class -ne 69) { continue } # olDistributionList
        $key = Get-Prop $it 'MosaiqId'
        if (-not $key) { continue }
        if (-not $existing.ContainsKey($key)) { $existing[$key] = [System.Collections.Generic.List[object]]::new() }
        $existing[$key].Add($it)
    }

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
        if ($same) {
            $result.unchanged++
            continue
        }
        try {
            $isNew = $sorted.Count -eq 0
            Write-List $g $sorted
            if ($isNew) { $result.created++ } else { $result.updated++ }
        } catch {
            $result.ok = $false
            $result.error = $_.Exception.Message
        }
    }

    foreach ($key in @($existing.Keys)) {
        if ($wanted.ContainsKey($key)) { continue }
        foreach ($p in $existing[$key]) { Remove-ForGood $p $key }
        $result.removed++
    }
    Finish
} catch {
    $result.ok = $false
    $result.error = $_.Exception.Message
    Finish
}
