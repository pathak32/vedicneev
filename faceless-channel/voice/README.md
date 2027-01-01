# Voice recordings (optional)

The channel posts with background music and subtitles only. To add your own
voice to a video later, record the subtitles of that video (read them from its
spec in `../specs/`), save the file here as `<spec id>.mp3`, for example
`vmv-d05-short.mp3`, and commit it before that video is made.
`make_day.py` mixes it in: your voice starts at 0.6 s and the music drops
under it. Videos already made are not changed.
