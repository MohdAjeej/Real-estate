"""Renders page images for the online viewer and checks the PDFs.
Run from the project root:  python -P scripts/brochure/pages.py
Requires PyMuPDF (pip install pymupdf) and Pillow."""
import io, os, sys
import pymupdf as fitz
from PIL import Image

out = os.path.join("public", "brochure")
pages_dir = os.path.join(out, "pages")
os.makedirs(pages_dir, exist_ok=True)
ok = True
for name, w_mm, h_mm in (("harbour-brochure-web.pdf", 210, 297), ("harbour-brochure-print.pdf", 216, 303)):
    doc = fitz.open(os.path.join(out, name))
    r = doc[0].rect
    size = (round(r.width / 72 * 25.4, 1), round(r.height / 72 * 25.4, 1))
    good = doc.page_count == 24 and abs(size[0] - w_mm) < 1 and abs(size[1] - h_mm) < 1
    ok &= good
    print(f"{name}: {doc.page_count} pages, {size[0]}x{size[1]} mm {'OK' if good else 'UNEXPECTED'}")
web = os.path.join(out, "harbour-brochure-web.pdf")
print(f"web PDF {os.path.getsize(web)/1e6:.1f} MB · print PDF {os.path.getsize(os.path.join(out, 'harbour-brochure-print.pdf'))/1e6:.1f} MB")
doc = fitz.open(web)
for i, page in enumerate(doc, 1):
    pix = page.get_pixmap(dpi=110)
    img = Image.open(io.BytesIO(pix.tobytes("png")))
    img.save(os.path.join(pages_dir, f"{i:02d}.webp"), "WEBP", quality=82)
print("Wrote", doc.page_count, "page images")
sys.exit(0 if ok else 1)
