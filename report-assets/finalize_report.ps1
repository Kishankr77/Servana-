param(
  [string]$Path = 'E:\Servana1\SERVANA_Project_Report.docx'
)

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0

try {
  $doc = $word.Documents.Open($Path, $false, $false)
  for ($pass = 0; $pass -lt 2; $pass++) {
    for ($i = 1; $i -le $doc.TablesOfContents.Count; $i++) {
      $doc.TablesOfContents.Item($i).Update() | Out-Null
    }
    $doc.Fields.Update() | Out-Null
    $doc.Repaginate()
  }
  $pages = $doc.ComputeStatistics(2)
  $words = $doc.ComputeStatistics(0)
  $chars = $doc.ComputeStatistics(3)
  $doc.Save()
  $doc.Close(0)
  Write-Output "pages=$pages words=$words characters=$chars"
}
finally {
  $word.Quit()
}
