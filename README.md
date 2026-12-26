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
| Logo on the loading screen, About, roof signs and buses | `src/assets/wub-logo.webp` |
| Address and other facts in About | `index.html` |
| Rooms: names, captions, where visitors stand | `src/rooms.js` |
| Entrance stairs and hall | `src/world/entrance.js` |
| Lobby, corridor, classrooms, labs, library, canteen | `src/world/interior.js` |
| Chairs, desks, lab equipment, indoor materials | `src/world/furniture.js` |

The front and back of the building are modelled by eye from photographs. The two ends, the lake's position and the
neighbourhood are approximate.

Inside, the entrance stairs, glass lobby and balcony follow photographs. The computer, electrical and science labs use the
furniture and equipment in WUB's published lab photos (https://eee.wub.edu.bd/main/lab_facilities). The hall, corridor,
classrooms, studio, library and canteen are illustrative, and so is the position of every room. The tour labels each room.

This is an unofficial model, not published by the university.
