# Castra · Roman Army Atlas

[Open the Atlas](https://atlas.qualisartifex.com/) · [Qualis Artifex library](https://qualisartifex.com/)

Explore Roman army formations, a legionary and equipment, museum scans, and a marching camp with seasonal lighting and a guided walk.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:8000/). The viewer needs WebGL 2 and HTTP to load its JavaScript modules, models, textures and WebAssembly decoder. No build or package installation is required.

## Check a change

- Open the legionary, choose an equipment item and return to the army explorer.
- Open Roman camp, walk the tent street and switch the season and time of day.
- Check [Meadow](https://atlas.qualisartifex.com/?view=meadow) and the [dagger scan](https://atlas.qualisartifex.com/?scan=dagger).
- For an optional local timing readout, open [the diagnostic view](http://127.0.0.1:8000/?campTiming=1) and select Roman camp.

## Source and credits

The initial commit contains the complete web application from Castra version 35. Serve the repository root as a static site. Preserve the relative directory layout and update versioned import URLs when changing cached scripts.

The Field notes panel and the individual artifact records identify third-party material and licenses. Keep the original credits, source links and license terms with the assets. Some scans are restricted to noncommercial use. See also [the Three.js license](vendor/THREE-LICENSE.txt).
