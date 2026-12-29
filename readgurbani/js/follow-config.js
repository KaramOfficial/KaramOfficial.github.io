/* Which follower Follow me uses here (README, "Longer notes") */
import { BUILD } from "gr/config.js";
export * from "gr/config.js";
export const FOLLOWER = +new URLSearchParams(location.search).get("follower") || (+BUILD.slice(1) > 107 ? 4 : 3);      // the phone's own copy of the reader may be from before it had the new one
export const NEW_FOLLOW = FOLLOWER >= 2;
