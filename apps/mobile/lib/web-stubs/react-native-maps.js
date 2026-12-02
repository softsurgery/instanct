const React = require("react");
const { View } = require("react-native");

const noop = () => { };
const noopAsync = async () => ({});

const MapView = React.forwardRef(function WebMapView(props, ref) {
  React.useImperativeHandle(ref, () => ({
    animateToRegion: noop,
    animateCamera: noop,
    setCamera: noop,
    fitToCoordinates: noop,
    fitToElements: noop,
    fitToSuppliedMarkers: noop,
    getMapBoundaries: noopAsync,
    getCamera: noopAsync,
    pointForCoordinate: noopAsync,
    coordinateForPoint: noopAsync,
  }));

  return React.createElement(
    View,
    { style: props.style, className: props.className },
    props.children,
  );
});

const Marker = React.forwardRef(function WebMarker(props, ref) {
  React.useImperativeHandle(ref, () => ({
    showCallout: noop,
    hideCallout: noop,
    redraw: noop,
    redrawCallout: noop,
  }));

  if (!props.children) return null;
  return React.createElement(View, { style: props.style }, props.children);
});

const Passthrough = (props) =>
  props.children ? React.createElement(View, { style: props.style }, props.children) : null;

module.exports = MapView;
module.exports.default = MapView;
module.exports.Marker = Marker;
module.exports.Callout = Passthrough;
module.exports.Circle = Passthrough;
module.exports.Polygon = Passthrough;
module.exports.Polyline = Passthrough;
module.exports.Heatmap = Passthrough;
module.exports.Overlay = Passthrough;
module.exports.UrlTile = Passthrough;
module.exports.WMSTile = Passthrough;
module.exports.PROVIDER_GOOGLE = "google";
module.exports.PROVIDER_DEFAULT = null;
