import { FiExternalLink, FiMap } from "react-icons/fi";
import type { InformationMap } from "../../api/informationMaps";

export function MapThumbnail({ map }: { map: InformationMap }) {
  return map.imageUrl ? <img loading="lazy" src={map.imageUrl} alt=""/> :
    <span className="tz-map-placeholder" aria-hidden="true">{map.mapType === "EXTERNAL" ? <FiExternalLink/> : <FiMap/>}</span>;
}
