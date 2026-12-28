/* Which follower Follow me uses here: the reader's own newest one. Only gr/followme.js sees this in place of the reader's
   config.js (the import map's scopes, index.html); there the new one is on for the reader's own address alone (its §13.3). */
import { FOLLOWER } from "gr/config.js";
export * from "gr/config.js";
export const NEW_FOLLOW = FOLLOWER >= 2;
