export const CITIES = [
  'All',
  'Pune & PCMC',
  'Mumbai MMR',
  'Delhi NCR',
  'Bengaluru',
  'Hyderabad',
  'Ahmedabad',
  'Chennai',
  'Kolkata',
  'Jaipur',
  'Lucknow',
]

export const LANDMARK_PRESETS = [
  { id: 'pune-shivajinagar', label: 'Pune • Shivajinagar', city: 'Pune & PCMC', lat: 18.5308, lng: 73.8475 },
  { id: 'pune-hinjewadi', label: 'Pune • Hinjewadi Phase 1', city: 'Pune & PCMC', lat: 18.5912, lng: 73.7389 },
  { id: 'pune-magarpatta', label: 'Pune • Magarpatta City', city: 'Pune & PCMC', lat: 18.5158, lng: 73.9272 },
  { id: 'mumbai-bkc', label: 'Mumbai • BKC', city: 'Mumbai MMR', lat: 19.0653, lng: 72.8673 },
  { id: 'mumbai-thane', label: 'Mumbai • Thane West', city: 'Mumbai MMR', lat: 19.186, lng: 72.9759 },
  { id: 'mumbai-vashi', label: 'Mumbai • Vashi Navi Mumbai', city: 'Mumbai MMR', lat: 19.0771, lng: 72.9986 },
  { id: 'delhi-cp', label: 'Delhi • Connaught Place', city: 'Delhi NCR', lat: 28.6315, lng: 77.2167 },
  { id: 'delhi-noida62', label: 'Delhi NCR • Noida Sec 62', city: 'Delhi NCR', lat: 28.6279, lng: 77.3649 },
  { id: 'delhi-rohini', label: 'Delhi • Rohini Sec 18', city: 'Delhi NCR', lat: 28.7383, lng: 77.1362 },
  { id: 'blr-mgroad', label: 'Bengaluru • MG Road', city: 'Bengaluru', lat: 12.9756, lng: 77.6066 },
  { id: 'blr-ecity', label: 'Bengaluru • Electronic City', city: 'Bengaluru', lat: 12.8452, lng: 77.6602 },
  { id: 'hyd-hitec', label: 'Hyderabad • HITEC City', city: 'Hyderabad', lat: 17.4435, lng: 78.3772 },
  { id: 'hyd-uppal', label: 'Hyderabad • Uppal Ring Rd', city: 'Hyderabad', lat: 17.4022, lng: 78.5597 },
  { id: 'amd-sg', label: 'Ahmedabad • SG Highway', city: 'Ahmedabad', lat: 23.0389, lng: 72.5078 },
  { id: 'amd-naroda', label: 'Ahmedabad • Naroda GIDC', city: 'Ahmedabad', lat: 23.0734, lng: 72.654 },
  { id: 'chn-guindy', label: 'Chennai • Guindy Kathipara', city: 'Chennai', lat: 13.0067, lng: 80.203 },
  { id: 'chn-ambattur', label: 'Chennai • Ambattur Estate', city: 'Chennai', lat: 13.0982, lng: 80.1615 },
  { id: 'kol-sec5', label: 'Kolkata • Salt Lake Sec V', city: 'Kolkata', lat: 22.5735, lng: 88.4331 },
  { id: 'kol-kasba', label: 'Kolkata • EM Bypass Ruby', city: 'Kolkata', lat: 22.5138, lng: 88.4017 },
  { id: 'jpr-mi', label: 'Jaipur • MI Road', city: 'Jaipur', lat: 26.9157, lng: 75.8056 },
  { id: 'jpr-sitapura', label: 'Jaipur • Sitapura RIICO', city: 'Jaipur', lat: 26.7838, lng: 75.8473 },
  { id: 'lko-gomti', label: 'Lucknow • Gomti Nagar', city: 'Lucknow', lat: 26.8548, lng: 81.0061 },
  { id: 'lko-tpnagar', label: 'Lucknow • Transport Nagar', city: 'Lucknow', lat: 26.7745, lng: 80.8842 },
]

export function getDefaultPairForCity(city) {
  if (!city || city === 'All') {
    return {
      start: LANDMARK_PRESETS[0],
      destination: LANDMARK_PRESETS[2],
    }
  }
  const matches = LANDMARK_PRESETS.filter((p) => p.city === city)
  return {
    start: matches[0] ?? LANDMARK_PRESETS[0],
    destination: matches[matches.length - 1] ?? LANDMARK_PRESETS[1],
  }
}
