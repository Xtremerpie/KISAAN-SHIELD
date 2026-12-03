export interface StateDistrictMap {
  state: string;
  districts: string[];
}

export const INDIAN_REGIONS: StateDistrictMap[] = [
  {
    state: 'Punjab',
    districts: ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Sangrur', 'Hoshiarpur', 'Moga'],
  },
  {
    state: 'Haryana',
    districts: ['Karnal', 'Hisar', 'Sirsa', 'Kurukshetra', 'Ambala', 'Rohtak', 'Panipat'],
  },
  {
    state: 'Uttar Pradesh',
    districts: ['Meerut', 'Lucknow', 'Varanasi', 'Agra', 'Bareilly', 'Kanpur Nagar', 'Gorakhpur'],
  },
  {
    state: 'Rajasthan',
    districts: ['Jaipur', 'Sri Ganganagar', 'Kota', 'Udaipur', 'Bikaner', 'Alwar'],
  },
  {
    state: 'Madhya Pradesh',
    districts: ['Indore', 'Bhopal', 'Ujjain', 'Sehore', 'Jabalpur', 'Sagar'],
  },
  {
    state: 'Maharashtra',
    districts: ['Nashik', 'Pune', 'Nagpur', 'Ahmednagar', 'Kolhapur', 'Solapur'],
  },
  {
    state: 'Gujarat',
    districts: ['Anand', 'Rajkot', 'Surat', 'Mehsana', 'Junagadh', 'Banaskantha'],
  },
  {
    state: 'Bihar',
    districts: ['Patna', 'Muzaffarpur', 'Bhagalpur', 'Gaya', 'Darbhanga', 'Purnia'],
  },
  {
    state: 'West Bengal',
    districts: ['Bardhaman', 'Hooghly', 'Nadia', 'Murshidabad', 'Medinipur'],
  },
];
