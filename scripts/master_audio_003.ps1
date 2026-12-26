param(
  [Parameter(Mandatory = $true)][string]$InputMp4,
  [Parameter(Mandatory = $true)][string]$OutputMp4
)
# Final Mastering Pass (Step 5):
# Takes the rendered video (which already mixes vo_polished.wav + bgm_ducked.wav + Remotion SFX)
# and applies broadcast loudnorm to -14 LUFS with a true peak limit of -1.0 dBTP.
ffmpeg -y -i $InputMp4 -c:v copy -af "loudnorm=I=-14:TP=-1.0:LRA=11" -c:a aac -b:a 320k -ar 48000 $OutputMp4
Write-Host "Mastered -> $OutputMp4 (-14 LUFS / -1.0 dBTP)"
