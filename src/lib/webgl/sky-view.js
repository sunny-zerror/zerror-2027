import { MathUtils, Quaternion, Vector3 } from "three";
import { pageSky, SKY_CLIMB, skyOpacity } from "@/lib/page-sky";

/*
 * Home's one sky as it's to be drawn (src/lib/page-sky.js says which way it's seen and how much of it
 * is out): the camera for planet/universe.js, for the page's backdrop (particle-volume.js).
 */

const UP = new Vector3(0, 1, 0);
const RIGHT = new Vector3(1, 0, 0);
const _aim = new Quaternion();
const _yaw = new Quaternion();
const _pitch = new Quaternion();

const view = { quaternion: new Quaternion(), fov: pageSky.fov, zoom: 1, aspect: 1, opacity: 1 };

/** The sky now, on a canvas of `aspect`: the camera to draw it with (universe.js update) and its `opacity` */
export function skyView(aspect) {
  const { climb, look, aim } = pageSky;
  // In step with the scroll (the page's smooth scroll is the ease), eased in and out as the call's view is
  climb.now = climb.to;
  const up = MathUtils.smoothstep(climb.now, 0, 1);

  // The call's mouse about the upright; the hero's turn; up into the stars, and the mouse's up and
  // down, about the view's own sideways
  _yaw.setFromAxisAngle(UP, look.yaw);
  _pitch.setFromAxisAngle(RIGHT, MathUtils.degToRad(SKY_CLIMB.tilt) * up + look.pitch);
  view.quaternion
    .copy(_yaw)
    .multiply(_aim.set(...aim))
    .multiply(_pitch);
  view.fov = pageSky.fov;
  view.zoom = pageSky.zoom;
  view.aspect = aspect;
  view.opacity = skyOpacity();
  return view;
}
