# WUB campus 3D tour

An interactive 3D view of the World University of Bangladesh permanent campus in Uttara, Dhaka.
Built with three.js and Vite. All geometry and textures are generated in code, so there are no model files to download.

```
npm install
npm run dev      # local preview
npm run build    # static site in dist/, ready for Vercel or any host
```

| To change | Edit |
| --- | --- |
| Places, camera views and captions | `src/places.js` |
| The building | `src/world/building.js` |
| Road, field, trees, lake, people | `src/world/site.js` |
| Morning, afternoon, sunset, night | `src/world/sky.js` |
| Address and other facts in About | `index.html` |

The front and back of the building are modelled by eye from photographs. The two ends, the lake's position and the
neighbourhood are approximate. The shield emblem is a simple stand-in for the official logo.
This is an unofficial model, not published by the university.
