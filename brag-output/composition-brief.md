# Hyperframes Composition Brief: ConvoMetrics (v2)

Output: brag-output/composition/ -> brag-output/brag.mp4. 1920x1080, 30 fps, 24 s.
Source: frontend/src (real UI), README.md. UI crops are captured with a headless browser from the running app on a fictional chat; nothing is mocked up.
Copy that must appear verbatim: "Who really does the talking?", "Your chat, counted.", "Drop in a chat." (caption), the app's own progress text and numbers.
Creative direction: bold color-blocked type, real UI at 2 to 3x, one answer ("Sam. 59.7%"). See brag-plan.md (the storyboard is the contract).
Avoid: tiny UI, empty frames, pale slideshow look, stat-card rows, glow or gradients, an unverified URL.
Audio: music vol-12 at 0.28 plus sparse SFX, all copied into composition/assets/.
Run `npx hyperframes check` before render (0 errors, 0 warnings at delivery).
