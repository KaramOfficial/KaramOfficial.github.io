/* Which follower Follow me uses here: the reader's own newest one (its §13.3, "What a move costs"), a step ahead of the reader itself,
   which stays on the one before until Karam says so. ?follower=3 tries that one for one visit. Only gr/followme.js sees this in place of
   the reader's config.js (the import map's scopes, index.html); there the new ones are on for the reader's own address alone. */
import { BUILD } from "gr/config.js";
export * from "gr/config.js";
export const FOLLOWER = +new URLSearchParams(location.search).get("follower") || (+BUILD.slice(1) > 107 ? 4 : 3);      // the phone's own copy of the reader may be from before it had the new one
export const NEW_FOLLOW = FOLLOWER >= 2;
