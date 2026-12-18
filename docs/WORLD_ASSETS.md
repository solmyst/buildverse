# World assets

The streets and sky use local copies of [Poly Haven CC0 assets](https://polyhaven.com/license).

- [Asphalt 02](https://polyhaven.com/a/asphalt_02) supplies the 1K diffuse and OpenGL normal maps. The water shader also reuses the normal map at a different scale.
- [Concrete Tiles 02](https://polyhaven.com/a/concrete_tiles_02) supplies the 1K diffuse map for paving.
- [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) supplies the sky panorama, resized from the tone-mapped JPEG.

The island uses metres as world units. A paved promenade and a sloping beach surround the ring road. Boats orbit at radii of 82, 88 and 94 metres. To expand the playable area, update the bounds, collision model, route tests and minimap together.

## Street models and character

See [the shipping credits](../public/models/credits.txt) for model sources and adaptations. The player uses the car asset with independently animated wheels. Traffic uses lightweight procedural vehicles. Apartment façades are assembled from imported door, trim and window sections on five lots. The campus and interactive towers retain custom geometry. Vegetation uses instanced glTF trees and shrubs alongside procedural plantings.

The player has an eleven-bone skeleton, weighted clothing meshes, rigid accessories and a white racing helmet with a smoked visor. The character uses no face photographs or facial textures. Locomotion and idle poses are procedural.

## Guided résumé

Open /#city/story for the guided route. The chapter data lives in lib/city-tour.ts. Use the Story button while playing to restart it, or jump between chapters using the timeline. A project opens in the reading panel. Back to my story resumes the same chapter paused.
