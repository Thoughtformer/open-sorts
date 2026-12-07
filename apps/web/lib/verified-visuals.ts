import type { Project } from "./catalog.ts";

export type VerifiedVisual = NonNullable<Project["thumbnail"]> & {
  /** Replaces existing low-res/header/banner thumbnail when true. */
  upgradeHeaderOrThumb?: boolean;
};

/**
 * Live-verified, source-attributed upstream project screenshots (audited 2026-11-29).
 * Every URL returned HTTP 200 with verified raster image bytes (PNG/JPEG/WebP/GIF),
 * non-logo/badge content showing the software or asset specimen in use, and direct
 * upstream attribution back to the project's pinned README or official site.
 */
export const verifiedProjectVisuals: Record<string, VerifiedVisual> = {
  // --- Upgraded from tiny thumb / generic header / banner ---
  "yomidevs/yomitan": {
    url: "https://raw.githubusercontent.com/yomidevs/yomitan/64b4eba7acc5ab2702504d863832261eb4fee2c7/img/ss-terms.png",
    creditUrl: "https://github.com/yomidevs/yomitan/blob/64b4eba7acc5ab2702504d863832261eb4fee2c7/README.md",
    creditLabel: "Screenshot · yomidevs/yomitan",
    kind: "screenshot",
    upgradeHeaderOrThumb: true,
  },
  "futsch1/medtimer": {
    url: "https://raw.githubusercontent.com/Futsch1/medTimer/d71961fe32fe65ea8c941ed71e104027ecb1973e/fastlane/metadata/android/en-US/images/phoneScreenshots/1.png",
    creditUrl: "https://github.com/Futsch1/medTimer/blob/d71961fe32fe65ea8c941ed71e104027ecb1973e/README.md",
    creditLabel: "Screenshot · Futsch1/medTimer",
    kind: "screenshot",
    upgradeHeaderOrThumb: true,
  },
  "kajisho5/ffmpeg-skill": {
    url: "https://raw.githubusercontent.com/kajisho5/ffmpeg-skill/b781b554d9f7df66b5a9ed5d8af388152046bbff/site/media/review_en.png",
    creditUrl: "https://github.com/kajisho5/ffmpeg-skill/blob/b781b554d9f7df66b5a9ed5d8af388152046bbff/README.md",
    creditLabel: "Screenshot · kajisho5/ffmpeg-skill",
    kind: "screenshot",
    upgradeHeaderOrThumb: true,
  },
  "karailker/restorax": {
    url: "https://raw.githubusercontent.com/karailker/restorax/7ea090e15c7af64c7488178bd5fe0590ca448065/docs/assets/restorations/sr_real_esrgan_after.png",
    creditUrl: "https://github.com/karailker/restorax/blob/7ea090e15c7af64c7488178bd5fe0590ca448065/README.md",
    creditLabel: "Screenshot · karailker/restorax",
    kind: "screenshot",
    upgradeHeaderOrThumb: true,
  },

  // --- High-priority workflow & Explore first-screen verified screenshots ---
  "darktable-org/darktable": {
    url: "https://user-images.githubusercontent.com/45535283/148689197-e53dd75f-32f1-4297-9a0f-a9547fd4e7c7.jpg",
    creditUrl: "https://github.com/darktable-org/darktable/blob/master/README.md",
    creditLabel: "Screenshot · darktable-org/darktable",
    kind: "screenshot",
  },
  "gathin23/cleanyourtv": {
    url: "https://raw.githubusercontent.com/Gathin23/cleanyourtv/3de030ded68a046cd45a79aab9e53fb031ce639b/themes/aurora/screenshot.jpg",
    creditUrl: "https://github.com/Gathin23/cleanyourtv/blob/3de030ded68a046cd45a79aab9e53fb031ce639b/README.md",
    creditLabel: "Screenshot · Gathin23/cleanyourtv",
    kind: "screenshot",
  },
  "pengchujin/aerial-tv": {
    url: "https://raw.githubusercontent.com/pengchujin/aerial-tv/fd7ff5ed3bb9ec92f1309c170cc5213a212ad4b0/site/img/home.jpg",
    creditUrl: "https://github.com/pengchujin/aerial-tv/blob/fd7ff5ed3bb9ec92f1309c170cc5213a212ad4b0/README.md",
    creditLabel: "Screenshot · pengchujin/aerial-tv",
    kind: "screenshot",
  },
  "ravensclawx/wup-homebrew": {
    url: "https://raw.githubusercontent.com/ravensclawx/wup-homebrew/ee559b5a78f6d827ac67317445845e40c39dcb09/wup-menu/docs/images/home.png",
    creditUrl: "https://github.com/ravensclawx/wup-homebrew/blob/ee559b5a78f6d827ac67317445845e40c39dcb09/README.md",
    creditLabel: "Screenshot · ravensclawx/wup-homebrew",
    kind: "screenshot",
  },
  "jitsi/jitsi-meet": {
    url: "https://raw.githubusercontent.com/jitsi/jitsi-meet/master/readme-img1.png",
    creditUrl: "https://github.com/jitsi/jitsi-meet/blob/master/README.md",
    creditLabel: "Screenshot · jitsi/jitsi-meet",
    kind: "screenshot",
  },
  "discourse/discourse": {
    url: "https://github.com/user-attachments/assets/abaaf30f-0cfb-4505-a530-6f8e5a43d24b",
    creditUrl: "https://github.com/discourse/discourse/blob/4ff81e1671aa62fc87ca9a49d356218e37febcdf/README.md",
    creditLabel: "Screenshot · discourse/discourse",
    kind: "screenshot",
  },
  "libretro/retroarch": {
    url: "https://raw.githubusercontent.com/libretro/RetroArch/0a5c06a51b79a539195f8f36c19159447c7a20f6/docs/XMB-main-menu.jpg",
    creditUrl: "https://github.com/libretro/RetroArch/blob/0a5c06a51b79a539195f8f36c19159447c7a20f6/README.md",
    creditLabel: "Screenshot · libretro/RetroArch",
    kind: "screenshot",
  },
  "stenzek/duckstation": {
    url: "https://raw.githubusercontent.com/stenzek/duckstation/md-images/main-qt.png",
    creditUrl: "https://github.com/stenzek/duckstation/blob/b58258af9c7a0fbca5bf728a0edfcfacaa882c73/README.md",
    creditLabel: "Screenshot · stenzek/duckstation",
    kind: "screenshot",
  },
  "dolphin-emu/dolphin": {
    url: "https://dolphin-emu.org/m/user/cache/bd/7e/bd7e8cd0daf7885e384dc4bba3fbdf8a.jpg",
    creditUrl: "https://dolphin-emu.org/",
    creditLabel: "Screenshot · dolphin-emu.org",
    kind: "screenshot",
  },
  "stirling-tools/stirling-pdf": {
    url: "https://raw.githubusercontent.com/Stirling-Tools/Stirling-PDF/ef8404937b7f6e8f7c65be4ca3c157e3ae09816e/docs/images/home-light.png",
    creditUrl: "https://github.com/Stirling-Tools/Stirling-PDF/blob/ef8404937b7f6e8f7c65be4ca3c157e3ae09816e/README.md",
    creditLabel: "Screenshot · Stirling-Tools/Stirling-PDF",
    kind: "screenshot",
  },
  "rt-bishop/look4sat": {
    url: "https://raw.githubusercontent.com/rt-bishop/Look4Sat/a471379f07eee32febc24b6824f1de304b26222a/fastlane/metadata/android/en-US/images/phoneScreenshots/1.png",
    creditUrl: "https://github.com/rt-bishop/Look4Sat/blob/a471379f07eee32febc24b6824f1de304b26222a/README.md",
    creditLabel: "Screenshot · rt-bishop/Look4Sat",
    kind: "screenshot",
  },
  "processing/p5.js": {
    url: "https://raw.githubusercontent.com/processing/p5.js/b9e2b3b2125ba982554b5ef392f0be272374eaa6/contributor_docs/images/p5-readme-sketch.png",
    creditUrl: "https://github.com/processing/p5.js/blob/b9e2b3b2125ba982554b5ef392f0be272374eaa6/README.md",
    creditLabel: "Screenshot · processing/p5.js",
    kind: "screenshot",
  },
  "4ian/gdevelop": {
    url: "https://raw.githubusercontent.com/4ian/GDevelop/master/newIDE/GDevelop%20screenshot.png",
    creditUrl: "https://github.com/4ian/GDevelop/blob/master/README.md",
    creditLabel: "Screenshot · 4ian/GDevelop",
    kind: "screenshot",
  },
  "ggml-org/whisper.cpp": {
    url: "https://user-images.githubusercontent.com/1991296/197356445-311c8643-9397-4e5e-b46e-0b4b4daa2530.png",
    creditUrl: "https://github.com/ggml-org/whisper.cpp/blob/master/README.md",
    creditLabel: "Screenshot · ggml-org/whisper.cpp",
    kind: "screenshot",
  },
  "cyruspastelero/demo-studio": {
    url: "https://raw.githubusercontent.com/cyruspastelero/demo-studio/c344e8cfc9d3ceb23e3f6ea2aaffe55d37f169cc/docs/img/editor.gif",
    creditUrl: "https://github.com/cyruspastelero/demo-studio/blob/c344e8cfc9d3ceb23e3f6ea2aaffe55d37f169cc/README.md",
    creditLabel: "Preview · cyruspastelero/demo-studio",
    kind: "screenshot",
    animated: true,
  },
  "commaai/opendbc": {
    url: "https://github.com/user-attachments/assets/ae89198e-561b-4210-a0d4-ccecd917577d",
    creditUrl: "https://github.com/commaai/opendbc/blob/master/README.md",
    creditLabel: "Screenshot · commaai/opendbc",
    kind: "screenshot",
  },
  "tombursch/kitchenowl": {
    url: "https://raw.githubusercontent.com/TomBursch/kitchenowl/c902045ff673070ed9192b04977c0a57499cd7c5/metadata/en-US/images/phoneScreenshots/groceries.png",
    creditUrl: "https://github.com/TomBursch/kitchenowl/blob/c902045ff673070ed9192b04977c0a57499cd7c5/README.md",
    creditLabel: "Screenshot · TomBursch/kitchenowl",
    kind: "screenshot",
  },
  "jetbrains/jetbrainsmono": {
    url: "https://raw.githubusercontent.com/JetBrains/JetBrainsMono/19371302b95d218af43299bce79ddbddd0bc364d/images/main-img@2x.png",
    creditUrl: "https://github.com/JetBrains/JetBrainsMono/blob/19371302b95d218af43299bce79ddbddd0bc364d/README.md",
    creditLabel: "Type specimen · JetBrains/JetBrainsMono",
    kind: "screenshot",
  },
  "intel/intel-one-mono": {
    url: "https://raw.githubusercontent.com/intel/intel-one-mono/40cd758a4a4f0178ef22d1f98837734325c4ab07/img/intel-one-mono-preview-image.png",
    creditUrl: "https://github.com/intel/intel-one-mono/blob/40cd758a4a4f0178ef22d1f98837734325c4ab07/README.md",
    creditLabel: "Type specimen · intel/intel-one-mono",
    kind: "screenshot",
  },
  "hiroki-abe-58/comfyui-pixrestore": {
    url: "https://raw.githubusercontent.com/hiroki-abe-58/ComfyUI-PixRestore/31181a65a12cfd61fe540e89280e4ceb74fa5656/docs/images/crop_p1_s7_l4_1to1.png",
    creditUrl: "https://github.com/hiroki-abe-58/ComfyUI-PixRestore/blob/31181a65a12cfd61fe540e89280e4ceb74fa5656/README.md",
    creditLabel: "Sample output · hiroki-abe-58/ComfyUI-PixRestore",
    kind: "screenshot",
  },
  "heribertg/klacks.api": {
    url: "https://raw.githubusercontent.com/HeribertG/Klacks.Api/35fae6f019976197362d16cc03390751b5f28d5c/docs/readme/schedule.webp",
    creditUrl: "https://github.com/HeribertG/Klacks.Api/blob/35fae6f019976197362d16cc03390751b5f28d5c/README.md",
    creditLabel: "Screenshot · HeribertG/Klacks.Api",
    kind: "screenshot",
  },
  "laurent22/joplin": {
    url: "https://raw.githubusercontent.com/laurent22/joplin/dev/Assets/WebsiteAssets/images/home-top-img.png",
    creditUrl: "https://github.com/laurent22/joplin/blob/c22ff6cc14d43844baf8f8f78e16769c967c762e/README.md",
    creditLabel: "Screenshot · laurent22/joplin",
    kind: "screenshot",
  },
  "qgis/qgis": {
    url: "https://raw.githubusercontent.com/qgis/QGIS/57b6c75c527045ba52b6b9fee2f4a9cceac81d30/images/README-md/qgis_map_showcase.png",
    creditUrl: "https://github.com/qgis/QGIS/blob/57b6c75c527045ba52b6b9fee2f4a9cceac81d30/README.md",
    creditLabel: "Screenshot · qgis/QGIS",
    kind: "screenshot",
  },
  "opensensenova/sensenova-u1": {
    url: "https://raw.githubusercontent.com/OpenSenseNova/SenseNova-U1/d2d9bd1426670bc46b5a344b7da4b9a888b8d6df/docs/assets/teaserU1.5.png",
    creditUrl: "https://github.com/OpenSenseNova/SenseNova-U1/blob/d2d9bd1426670bc46b5a344b7da4b9a888b8d6df/README.md",
    creditLabel: "Sample output · OpenSenseNova/SenseNova-U1",
    kind: "screenshot",
  },
  "mrbizarro/phosphene": {
    url: "https://raw.githubusercontent.com/mrbizarro/Phosphene/3714a0378e1de71b8b6464b03ed2f4a4e94353fd/assets/readme/app_editor.webp",
    creditUrl: "https://github.com/mrbizarro/Phosphene/blob/3714a0378e1de71b8b6464b03ed2f4a4e94353fd/README.md",
    creditLabel: "Screenshot · mrbizarro/Phosphene",
    kind: "screenshot",
  },
  "actualbudget/actual": {
    url: "https://raw.githubusercontent.com/actualbudget/actual/a8bed4949a1b51ced3e71b37c7155cf749fec73e/demo.png",
    creditUrl: "https://github.com/actualbudget/actual/blob/a8bed4949a1b51ced3e71b37c7155cf749fec73e/README.md",
    creditLabel: "Screenshot · actualbudget/actual",
    kind: "screenshot",
  },
  "plankanban/planka": {
    url: "https://raw.githubusercontent.com/plankanban/planka/master/assets/pro/dashboard.png",
    creditUrl: "https://github.com/plankanban/planka/blob/2cf423824a09f84df7dc3acf0ded9a700292d882/README.md",
    creditLabel: "Screenshot · plankanban/planka",
    kind: "screenshot",
  },
  "firefly-iii/firefly-iii": {
    url: "https://raw.githubusercontent.com/firefly-iii/firefly-iii/develop/.github/assets/img/ipad-complete.png",
    creditUrl: "https://github.com/firefly-iii/firefly-iii/blob/cb8f968da72ac11d177986ca8d7028b66fcb209e/readme.md",
    creditLabel: "Screenshot · firefly-iii/firefly-iii",
    kind: "screenshot",
  },
  "hydra-synth/hydra": {
    url: "https://raw.githubusercontent.com/hydra-synth/hydra/523e0feaf3f49899b759ce0e7afabe0114ddfe2b/docs/assets/hydra-3-01.png",
    creditUrl: "https://github.com/hydra-synth/hydra/blob/523e0feaf3f49899b759ce0e7afabe0114ddfe2b/README.md",
    creditLabel: "Screenshot · hydra-synth/hydra",
    kind: "screenshot",
  },
  "patriciogonzalezvivo/glslviewer": {
    url: "https://raw.githubusercontent.com/patriciogonzalezvivo/glslViewer/909abb1aad729e2488de9d8c8358a4d81b564478/.github/images/03.gif",
    creditUrl: "https://github.com/patriciogonzalezvivo/glslViewer/blob/909abb1aad729e2488de9d8c8358a4d81b564478/README.md",
    creditLabel: "Preview · patriciogonzalezvivo/glslViewer",
    kind: "screenshot",
    animated: true,
  },
  "mzulali/xj-scanner": {
    url: "https://raw.githubusercontent.com/MZULALI/xj-scanner/9239683e5743b9294f26358366a9c5a744a329d5/docs/img/plug.jpg",
    creditUrl: "https://github.com/MZULALI/xj-scanner/blob/9239683e5743b9294f26358366a9c5a744a329d5/README.md",
    creditLabel: "Hardware photo · MZULALI/xj-scanner",
    kind: "screenshot",
  },
  "qalculate/qalculate-gtk": {
    url: "https://raw.githubusercontent.com/Qalculate/qalculate-gtk/master/data/qalculate-gtk-appdata-1.png",
    creditUrl: "https://github.com/Qalculate/qalculate-gtk/blob/master/README.md",
    creditLabel: "Screenshot · Qalculate/qalculate-gtk",
    kind: "screenshot",
  },
  "zzllrr/mather": {
    url: "https://raw.githubusercontent.com/zzllrr/mather/master/img/zzllrr-mather-demo.jpg",
    creditUrl: "https://github.com/zzllrr/mather/blob/master/README.md",
    creditLabel: "Screenshot · zzllrr/mather",
    kind: "screenshot",
  },
  "cncjs/cncjs": {
    url: "https://user-images.githubusercontent.com/4861133/33970662-4a8244b2-e018-11e7-92ab-5a379e3de461.PNG",
    creditUrl: "https://github.com/cncjs/cncjs/blob/master/README.md",
    creditLabel: "Screenshot · cncjs/cncjs",
    kind: "screenshot",
  },
  "meerk40t/meerk40t": {
    url: "https://github.com/user-attachments/assets/e56135a2-7b1f-44be-9761-b92931e300f6",
    creditUrl: "https://github.com/meerk40t/meerk40t/blob/main/README.md",
    creditLabel: "Screenshot · meerk40t/meerk40t",
    kind: "screenshot",
  },
  "florianfesti/boxes": {
    url: "https://raw.githubusercontent.com/florianfesti/boxes/9ae1b7aea64120923f4b70a7e04a498f824643b4/static/samples/NotesHolder.jpg",
    creditUrl: "https://github.com/florianfesti/boxes/blob/9ae1b7aea64120923f4b70a7e04a498f824643b4/README.md",
    creditLabel: "Sample build · florianfesti/boxes",
    kind: "screenshot",
  },

  // --- Official project website screenshots (verified direct project hosts) ---
  "inkscape/inkscape": {
    url: "https://media.inkscape.org/media/news/uploads/flourishing_inkscape_CC-By-SA_4.0_Sreya_Saju_800x683.png",
    creditUrl: "https://inkscape.org/",
    creditLabel: "Artwork · inkscape.org (CC BY-SA 4.0 Sreya Saju)",
    kind: "screenshot",
  },
  "organicmaps/organicmaps": {
    url: "https://organicmaps.app/images/screenshots/hiking.jpg",
    creditUrl: "https://organicmaps.app/",
    creditLabel: "Screenshot · organicmaps.app",
    kind: "screenshot",
  },
  "free-astro/siril": {
    url: "https://siril.org/images/lede-hero/SxTRr-_Hnowx_1824x0_cczXV3LN.jpg",
    creditUrl: "https://siril.org/",
    creditLabel: "Screenshot · siril.org",
    kind: "screenshot",
  },
  "musescore/musescore": {
    url: "https://musescore.org/themes/musescore_theme/images/frontpage/laptop/laptop_desktop_1x.png?cache-v1",
    creditUrl: "https://musescore.org/en",
    creditLabel: "Screenshot · musescore.org",
    kind: "screenshot",
  },
  "zotero/zotero": {
    url: "https://www.zotero.org/static/images/home/screenshot-7.0.png",
    creditUrl: "https://www.zotero.org/",
    creditLabel: "Screenshot · zotero.org",
    kind: "screenshot",
  },
  "stellarium/stellarium": {
    url: "https://stellarium.org/img/slideshow/slide-1.jpg",
    creditUrl: "https://stellarium.org/",
    creditLabel: "Screenshot · stellarium.org",
    kind: "screenshot",
  },
  "godotengine/godot": {
    url: "https://godotengine.org/assets/features/editor-frame.webp?2",
    creditUrl: "https://godotengine.org/features/",
    creditLabel: "Screenshot · godotengine.org",
    kind: "screenshot",
  },
  "audacity/audacity": {
    url: "https://www.audacityteam.org/_astro/hero-surface-studio-darkened.Bg6vZ4zE_Z1E7Af.webp",
    creditUrl: "https://www.audacityteam.org/",
    creditLabel: "Screenshot · audacityteam.org",
    kind: "screenshot",
  },
  "hargata/lubelog": {
    url: "https://lubelogger.com/dashboard.webp",
    creditUrl: "https://lubelogger.com/",
    creditLabel: "Screenshot · lubelogger.com",
    kind: "screenshot",
  },
  "farmos/farmos": {
    url: "https://farmos.org/static/1712a78b538b8fd67435e56d08ce793b/21b4d/screenshot.png",
    creditUrl: "https://farmos.org/",
    creditLabel: "Screenshot · farmos.org",
    kind: "screenshot",
  },

  // --- Official AppStream (Flathub) & docs screenshots (2026-11-29 second pass) ---
  "kde/krita": {
    url: "https://dl.flathub.org/media/org/kde/krita/fd8997858cedcfabc3b4278d54d5cb47/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/org.kde.krita",
    creditLabel: "Screenshot · KDE Krita (AppStream)",
    kind: "screenshot",
  },
  "kde/kdenlive": {
    url: "https://dl.flathub.org/media/org/kde/kdenlive.desktop/43ea1daa3a961b305292f8cd7ccae60f/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/org.kde.kdenlive",
    creditLabel: "Screenshot · KDE Kdenlive (AppStream)",
    kind: "screenshot",
  },
  "kde/digikam": {
    url: "https://dl.flathub.org/media/org/kde/digikam.desktop/8d00ac8f4fc4e26502d3ecf0260325dd/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/org.kde.digikam",
    creditLabel: "Screenshot · KDE digiKam (AppStream)",
    kind: "screenshot",
  },
  "kde/kstars": {
    url: "https://dl.flathub.org/media/org/kde/kstars.desktop/cebeeb4a3204e4c3d3cc011276761df7/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/org.kde.kstars",
    creditLabel: "Screenshot · KDE KStars (AppStream)",
    kind: "screenshot",
  },
  "kovidgoyal/calibre": {
    url: "https://dl.flathub.org/media/com/calibre_ebook/calibre/edadcf0cc1e8cd096007a062569b8bc2/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/com.calibre_ebook.calibre",
    creditLabel: "Screenshot · Calibre (AppStream)",
    kind: "screenshot",
  },
  "ankitects/anki": {
    url: "https://dl.flathub.org/media/net/ankiweb/Anki/844887dbd05a52ecf890ddd79317b1ff/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/net.ankiweb.Anki",
    creditLabel: "Screenshot · Anki (AppStream)",
    kind: "screenshot",
  },
  "calcprogrammer1/openrgb": {
    url: "https://dl.flathub.org/media/org/openrgb/OpenRGB/24f61561827f19003c930ac7261ea1ee/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/org.openrgb.OpenRGB",
    creditLabel: "Screenshot · OpenRGB (AppStream)",
    kind: "screenshot",
  },
  "kiwix/kiwix-desktop": {
    url: "https://dl.flathub.org/media/org/kiwix/desktop/b944cbcb8f1ae8481e7b48dc8fe7da48/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/org.kiwix.desktop",
    creditLabel: "Screenshot · Kiwix (AppStream)",
    kind: "screenshot",
  },
  "keepassxreboot/keepassxc": {
    url: "https://dl.flathub.org/media/org/keepassxc/KeePassXC.desktop/8703bd4e659abcb1dac1d6646881bb00/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/org.keepassxc.KeePassXC",
    creditLabel: "Screenshot · KeePassXC (AppStream)",
    kind: "screenshot",
  },
  "gramps-project/gramps": {
    url: "https://dl.flathub.org/media/org/gramps_project/Gramps/6163e36ed30c397d627e18a181313594/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/org.gramps_project.Gramps",
    creditLabel: "Screenshot · Gramps (AppStream)",
    kind: "screenshot",
  },
  "lmms/lmms": {
    url: "https://dl.flathub.org/media/io/lmms/LMMS/90ac0520dc34fed9f05eaeefe624e3aa/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/io.lmms.LMMS",
    creditLabel: "Screenshot · LMMS (AppStream)",
    kind: "screenshot",
  },
  "prismlauncher/prismlauncher": {
    url: "https://dl.flathub.org/media/org/prismlauncher/PrismLauncher/61a6268120825540bced2adcb8e6b734/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/org.prismlauncher.PrismLauncher",
    creditLabel: "Screenshot · Prism Launcher (AppStream)",
    kind: "screenshot",
  },
  "scribusproject/scribus": {
    url: "https://dl.flathub.org/media/net/scribus/Scribus/48ad39685c76efc094f785ce90f3743e/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/net.scribus.Scribus",
    creditLabel: "Screenshot · Scribus (AppStream)",
    kind: "screenshot",
  },
  "fontforge/fontforge": {
    url: "https://dl.flathub.org/media/org/fontforge/FontForge/2b9c2c6e74e1ae49618cc67bd81d693c/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/org.fontforge.FontForge",
    creditLabel: "Screenshot · FontForge (AppStream)",
    kind: "screenshot",
  },
  "blakeblackshear/frigate": {
    url: "https://frigate.video/images/live.webp",
    creditUrl: "https://frigate.video/",
    creditLabel: "Screenshot · frigate.video",
    kind: "screenshot",
  },
  "syncthing/syncthing": {
    url: "https://docs.syncthing.net/_images/gs1.png",
    creditUrl: "https://docs.syncthing.net/intro/getting-started.html",
    creditLabel: "Screenshot · docs.syncthing.net",
    kind: "screenshot",
  },
  "chocobozzz/peertube": {
    url: "https://docs.joinpeertube.org/assets/landing-page.Rl3b_haN.jpg",
    creditUrl: "https://docs.joinpeertube.org/",
    creditLabel: "Screenshot · docs.joinpeertube.org",
    kind: "screenshot",
  },
  "gnome/gimp": {
    url: "https://www.gimp.org/screenshots/linux_fullscreen.jpg",
    creditUrl: "https://www.gimp.org/screenshots/",
    creditLabel: "Screenshot · gimp.org",
    kind: "screenshot",
  },
  "prusa3d/prusaslicer": {
    url: "https://assets.prusa3d.com/cdn-cgi/image/width=1453,height=949,quality=85,format=auto/https://storage.googleapis.com/prusa3d-content-prod-14e8-asset-manager-prod/7628da13-cce4-46ad-87d7-0360c1c630a9.jpg",
    creditUrl: "https://www.prusa3d.com/page/prusaslicer_424/",
    creditLabel: "Screenshot · prusa3d.com",
    kind: "screenshot",
  },
  "immich-app/immich": {
    url: "https://raw.githubusercontent.com/immich-app/immich/main/design/immich-screenshots.png",
    creditUrl: "https://github.com/immich-app/immich/blob/main/README.md",
    creditLabel: "Screenshot · immich-app/immich",
    kind: "screenshot",
  },
  "sagemath/sage": {
    url: "https://www.sagemath.org/pix/sage-made-graphics/graphics-region_plot.png",
    creditUrl: "https://www.sagemath.org/tour-graphics.html",
    creditLabel: "Sample output · sagemath.org",
    kind: "screenshot",
    demoUrl: "https://www.sagemath.org/pix/sage-made-graphics/interact_ani_sage.gif",
    demoLabel: "Interactive plot demo · sagemath.org",
  },

  // --- Newly added competitor-surfaced candidates with verified covers ---
  "dprojects/woodworking": {
    url: "https://raw.githubusercontent.com/dprojects/Woodworking/master/Screenshots/c1r1.png",
    creditUrl: "https://github.com/dprojects/Woodworking/blob/master/README.md",
    creditLabel: "Screenshot · dprojects/Woodworking",
    kind: "screenshot",
  },
  "lairdubois/lairdubois-opencutlist-sketchup-extension": {
    url: "https://raw.githubusercontent.com/lairdubois/lairdubois-opencutlist-sketchup-extension/master/docs/img/capture-parts-list.jpg",
    creditUrl: "https://github.com/lairdubois/lairdubois-opencutlist-sketchup-extension/blob/master/README.md",
    creditLabel: "Screenshot · OpenCutList",
    kind: "screenshot",
  },
  "antennapod/antennapod": {
    url: "https://raw.githubusercontent.com/AntennaPod/StoreMetadata/main/listings/en-US/graphics/phone-screenshots/00.png",
    creditUrl: "https://github.com/AntennaPod/AntennaPod/blob/develop/README.md",
    creditLabel: "Screenshot · AntennaPod/AntennaPod",
    kind: "screenshot",
  },
  "flauncher/flauncher": {
    url: "https://gitlab.com/flauncher/flauncher/-/raw/master/screenshots/Screenshot_1624378896.png",
    creditUrl: "https://gitlab.com/flauncher/flauncher/-/blob/master/README.md",
    creditLabel: "Screenshot · flauncher/flauncher",
    kind: "screenshot",
  },
  "sharex/sharex": {
    url: "https://getsharex.com/img/ShareX_Screenshot.png",
    creditUrl: "https://github.com/ShareX/ShareX/blob/develop/README.md",
    creditLabel: "Screenshot · getsharex.com",
    kind: "screenshot",
  },
  "koreader/koreader": {
    url: "https://raw.githubusercontent.com/koreader/koreader-artwork/master/koreader-menu-thumbnail.png",
    creditUrl: "https://github.com/koreader/koreader/blob/master/README.md",
    creditLabel: "Screenshot · koreader/koreader",
    kind: "screenshot",
  },
  "johnfactotum/foliate": {
    url: "https://dl.flathub.org/media/com/github/johnfactotum.Foliate/50c58d8da7fe3fa08d1fbf5174369d7d/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/com.github.johnfactotum.Foliate",
    creditLabel: "Screenshot · Foliate (AppStream)",
    kind: "screenshot",
  },
  "kde/tellico": {
    url: "https://dl.flathub.org/media/org/kde/tellico.desktop/b408ebfc24564967775dbd77616d6bfc/screenshots/image-1_orig.png",
    creditUrl: "https://flathub.org/apps/org.kde.tellico",
    creditLabel: "Screenshot · KDE Tellico (AppStream)",
    kind: "screenshot",
  },
  "invoiceshelf/invoiceshelf": {
    url: "https://invoiceshelf.com/images/screenshots/v3/invoices-1200.webp",
    creditUrl: "https://invoiceshelf.com/",
    creditLabel: "Screenshot · invoiceshelf.com",
    kind: "screenshot",
  },
  "daya0576/beaverhabits": {
    url: "https://beaverhabits.com/landing/statics/screenshot-1.jpg",
    creditUrl: "https://beaverhabits.com/",
    creditLabel: "Screenshot · beaverhabits.com",
    kind: "screenshot",
  },
};

export function applyVerifiedVisual(project: Project): Project {
  const match = verifiedProjectVisuals[project.repo.trim().toLowerCase()];
  if (!match) return project;
  if (project.thumbnail && !match.upgradeHeaderOrThumb) return project;
  return {
    ...project,
    thumbnail: {
      url: match.url,
      creditUrl: match.creditUrl,
      creditLabel: match.creditLabel,
      kind: match.kind,
      ...(match.animated ? { animated: true } : {}),
      ...(match.demoUrl ? { demoUrl: match.demoUrl } : {}),
      ...(match.demoLabel ? { demoLabel: match.demoLabel } : {}),
    },
  };
}
