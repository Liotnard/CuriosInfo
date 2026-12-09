import path from "node:path";
import {refreshCollectionSources} from "./collection-sources";
import {privateCollectionDir} from "./collection-maintenance";
refreshCollectionSources(path.resolve(process.env.JSON_DB_DIR||"data"),privateCollectionDir()).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e.message);process.exitCode=1;});
