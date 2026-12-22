from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor

# Create presentation
prs = Presentation()

# Slide 1: Title Slide (The Vision)
slide_1 = prs.slides.add_slide(prs.slide_layouts[0])
title_1 = slide_1.shapes.title
subtitle_1 = slide_1.placeholders[1]

title_1.text = "\nYour Ideas, in Moments"
subtitle_1.text = "Track 5: I Have an Idea — AI Helps Me Build It\n\nProblem: You have the idea, but not a team of 50 engineers.\nSolution: What if you could just draw your idea and let AI build it?"

# Slide 2: The Solution
slide_2 = prs.slides.add_slide(prs.slide_layouts[1])
title_2 = slide_2.shapes.title
content_2 = slide_2.placeholders[1]

title_2.text = "The Solution: Meet Samsaar"
tf_2 = content_2.text_frame
tf_2.text = "Draw Your Ideas into Reality"

p = tf_2.add_paragraph()
p.text = "Infinite Canvas: A fluid, drag-and-drop workspace to brainstorm and wireframe concepts."
p.level = 1

p = tf_2.add_paragraph()
p.text = "AI-Powered Scaffolding: Google Gemini reads your sketches and instantly transforms them into production-ready React and Tailwind components."
p.level = 1

p = tf_2.add_paragraph()
p.text = "From Sketch to Startup: Stop fighting with CSS. If you can imagine it and sketch it, Samsaar’s AI can build it right before your eyes."
p.level = 1

# Slide 3: The Tech & Impact
slide_3 = prs.slides.add_slide(prs.slide_layouts[1])
title_3 = slide_3.shapes.title
content_3 = slide_3.placeholders[1]

title_3.text = "Built Like a Real Startup"
tf_3 = content_3.text_frame
tf_3.text = "Real code. Real routing. Ready to deploy."

p = tf_3.add_paragraph()
p.text = "Smart Multi-Page Export: AI intelligently links multiple pages together and exports your entire project as a deployable .zip file."
p.level = 1

p = tf_3.add_paragraph()
p.text = "Robust Tech Stack: Next.js, Redux Toolkit (flawless Undo/Redo), and Convex (Real-time DB)."
p.level = 1

p = tf_3.add_paragraph()
p.text = "The Impact: Democratizing software development. Empowering the next generation of founders to build prototypes instantly."
p.level = 1

# Save the presentation
prs.save("Samsaar_Pitch.pptx")
print("Presentation generated successfully at Samsaar_Pitch.pptx")
