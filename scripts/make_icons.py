import os
from PIL import Image

def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    public_dir = os.path.join(base_dir, "frontend", "public")
    source_logo_path = os.path.join(public_dir, "stocksensei_logo.png")

    if not os.path.exists(source_logo_path):
        raise FileNotFoundError(f"Source logo not found at {source_logo_path}")

    img = Image.open(source_logo_path).convert("RGBA")
    print(f"Source image loaded from {source_logo_path}, size={img.size}")

    # 1. icon-192.png (192x192)
    icon_192 = img.resize((192, 192), Image.Resampling.LANCZOS)
    icon_192_path = os.path.join(public_dir, "icon-192.png")
    icon_192.save(icon_192_path, "PNG")
    print(f"Saved {icon_192_path} (192x192)")

    # 2. icon-512.png (512x512)
    icon_512 = img.resize((512, 512), Image.Resampling.LANCZOS)
    icon_512_path = os.path.join(public_dir, "icon-512.png")
    icon_512.save(icon_512_path, "PNG")
    print(f"Saved {icon_512_path} (512x512)")

    # 3. apple-touch-icon.png (180x180)
    apple_icon = img.resize((180, 180), Image.Resampling.LANCZOS)
    apple_icon_path = os.path.join(public_dir, "apple-touch-icon.png")
    apple_icon.save(apple_icon_path, "PNG")
    print(f"Saved {apple_icon_path} (180x180)")

    # 4. og-image.png (1200x630, logo centered on #0a0f1e)
    # Background color #0a0f1e = RGB(10, 15, 30)
    bg_color = (10, 15, 30, 255)
    og_image = Image.new("RGBA", (1200, 630), bg_color)
    
    # Scale logo nicely for og-image (e.g. 400x400 or preserving aspect ratio within 400x400)
    target_logo_size = 400
    logo_w, logo_h = img.size
    ratio = min(target_logo_size / logo_w, target_logo_size / logo_h)
    new_w, new_h = int(logo_w * ratio), int(logo_h * ratio)
    scaled_logo = img.resize((new_w, new_h), Image.Resampling.LANCZOS)

    offset_x = (1200 - new_w) // 2
    offset_y = (630 - new_h) // 2
    og_image.paste(scaled_logo, (offset_x, offset_y), scaled_logo)

    og_image_path = os.path.join(public_dir, "og-image.png")
    og_image.save(og_image_path, "PNG")
    print(f"Saved {og_image_path} (1200x630)")

if __name__ == "__main__":
    main()
