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

function Write-Part($dl, $name, $body, $key, $hash, $index, $count, $members) {
    $mail = New-Recipients $members
    try {
        while ($dl.MemberCount -gt 0) { $dl.RemoveMember($dl.GetMember(1)) }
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
    } finally {
        $mail.Close(1) # olDiscard
    }
}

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
        try {
            for ($i = 0; $i -lt $chunks.Count; $i++) {
                if ($i -lt $parts.Count) {
                    $dl = $parts[$i]
                } else {
                    $dl = $script:folder.Items.Add('IPM.DistList')
                    $parts.Add($dl)
                }
                $name = if ($chunks.Count -eq 1) { $g.name } else { "$($g.name) ($($i + 1)/$($chunks.Count))" }
                Write-Part $dl $name $g.body $g.key $g.hash ($i + 1) $chunks.Count $chunks[$i]
            }
            # Parts no longer needed.
            for ($i = $parts.Count - 1; $i -ge $chunks.Count; $i--) {
                $parts[$i].Delete()
                $parts.RemoveAt($i)
            }
            $script:result.parts += $chunks.Count
            return
        } catch {
            $lastError = $_.Exception.Message
        }
    }
    # Plain ASCII only in this script: PowerShell reads curly quotes as string delimiters.
    throw ('"' + $g.name + '": ' + $lastError)
}

try {
    $job = [IO.File]::ReadAllText($InputPath, [Text.Encoding]::UTF8) | ConvertFrom-Json
    try {
        $script:ol = New-Object -ComObject Outlook.Application
    } catch {
        $result.ok = $false
        $result.error = "Outlook couldn't be started: $($_.Exception.Message)"
        Finish
    }
    $ns = $ol.GetNamespace('MAPI')
    $contacts = $ns.GetDefaultFolder(10) # olFolderContacts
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
        foreach ($p in $existing[$key]) { $p.Delete() }
        $result.removed++
    }
    Finish
} catch {
    $result.ok = $false
    $result.error = $_.Exception.Message
    Finish
}
