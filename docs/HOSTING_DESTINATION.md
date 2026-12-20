# Live LunarShift hosting handoff

**Play:** https://voiddevs.brenism.com/

The owner authorized hosting by any workable method. The shipped artifact is a faithful browser port of the existing GameMaker/GML MVP, with the same mission rules, dialogue, assets and four NASA journal cards. It is separate from an official GameMaker-generated export. Native GML and assets are preserved.

Nginx on dev VM140, 192.168.20.125:8080, serves /var/www/voiddevs/current. Public traffic reaches it through the existing VPS and Traefik Gateway. DNS and trusted Let's Encrypt HTTPS are verified. The previous preparation release remains available for rollback.

The port's mission module is an exact native-source translation after export/let/Math.max syntax substitutions. Fifteen unit tests pass. Public browser tests cover both three-star routes, the two-star optional ending, research guards, journal/source controls, reading-time resource safety, keyboard/mouse, retry, independent visitors, mobile layout and zero browser errors. All 22 public files match source hashes; all eleven sprites load.

The current mission ends with outgoing-crew liftoff after the lunar-base handover, followed by stars. Orbital insertion is not simulated.

The source and tests are in the VoidDevs hosting repository on the controller; a private Git bundle is copied alongside Task's output for maintenance. Only production browser files are in the public root. Keep source archives, tests, manifests and administrator credentials outside that root.

Future browser changes should preserve the native mission contract and source/asset notices. Stage and verify an immutable release, then atomically change the live symlink. Browser and native source are maintained separately; no automatic GameMaker export is claimed.
