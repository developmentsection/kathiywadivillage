import { useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  Building2,
  CalendarDays,
  ChefHat,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  ExternalLink,
  Globe2,
  Heart,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu as MenuIcon,
  Phone,
  Quote,
  RefreshCw,
  Search,
  Star,
  TrendingUp,
  Upload,
  Users,
  Utensils,
  X,
} from 'lucide-react'
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaWhatsapp } from 'react-icons/fa6'
import './App.css'
import {
  fetchOwnerLeads,
  fetchOwnerStats,
  fetchTrackingSettings,
  getOwnerSession,
  importOwnerLeads,
  ownerNeedsSetup,
  ownerSetup,
  ownerSignIn,
  ownerSignOut,
  parseLeadsCsv,
  persistLead,
  saveTrackingSettings,
  updateOwnerLeadStatus,
} from './leadService'
import { captureAttribution, initPixel, trackClick, trackPageView, watchLinkClicks } from './tracking'

const WA = '919925055330'
const phone = '+91 99250 55330'
const email = 'info@kathiyawadivillage.com'
const franchisePhone = '+91 9173071513'
const franchiseWA = '919173071513'
const franchiseEmail = 'Franchise@kathiyawadivillage.com'
const instagramUrl = 'https://www.instagram.com/kathiyawadi_village'
const hours = '11:00 AM - 3:00 PM & 7:00 PM - 11:00 PM'
const weekendNote = 'Saturday, Sunday and festive-season tables fill quickly. Please book in advance and visit only after branch confirmation.'
const usaLocationPath = '/locations/new-jersey-usa'
const customerCount = '10 Lac+'
const customerServedLabel = 'Customer Served'
const bookingSlots = [
  '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00', '22:30',
]

// `rating` is copied from each branch's Google listing (`mapsUrl`). When updating
// the ratings, check all branches and change this date too.
const ratingsCheckedOn = '23 December 2026'

const branches = [
  {
    slug: 'sama',
    city: 'Vadodara',
    rating: '4.5',
    reviews: '4.8K',
    mapsUrl: 'https://www.google.com/maps?cid=823691607447162242',
    cardImage: '/images/v2/loc-sama.webp',
    dishImage: '/images/v2/dish-sama.webp',
    name: 'Sama',
    capacity: '130+',
    address: 'Sama-Savli Rd, Vemali, Vadodara, Gujarat 390024',
    tag: 'Family flagship',
    wa: '919081219990',
    phone: '+91 90812 19990',
    mapQuery: 'Sama-Savli Rd, Vemali, Vadodara, Gujarat 390024',
    reviewQuery: 'Kathiyawadi Village, Sama-Savli Rd, Vemali, Vadodara, Gujarat 390024',
    heroImage: '/images/kv/interior.webp',
  },
  {
    slug: 'bhayli',
    city: 'Vadodara',
    rating: '4.7',
    reviews: '2.5K',
    mapsUrl: 'https://www.google.com/maps?cid=10536025816411421872',
    cardImage: '/images/v2/loc-bhayli.webp',
    dishImage: '/images/v2/dish-bhayli.webp',
    name: 'Bhayli (Vasna)',
    capacity: '120+',
    address: 'Vasant Vihar FF 105, Nilamber Bellisimmo 3, Bhayli, Vadodara, Gujarat 391410',
    tag: 'Celebration favourite',
    wa: '919173361977',
    phone: '+91 91733 61977',
    mapQuery: 'Vasant Vihar FF 105, Nilamber Bellisimmo 3, Bhayli, Vadodara, Gujarat 391410',
    reviewQuery: 'Kathiyawadi Village, Vasant Vihar FF 105, Nilamber Bellisimmo 3, Bhayli, Vadodara, Gujarat 391410',
  },
  {
    slug: 'manjalpur',
    city: 'Vadodara',
    rating: '4.6',
    mapsUrl: 'https://www.google.com/maps?cid=14193283432455836532',
    cardImage: '/images/branches/manjalpur/main-hall.webp',
    heroImage: '/images/branches/manjalpur/main-hall.webp',
    heroPosition: 'center 32%',
    // Real Manjalpur photos (size: 'big' = large tile, 'wide' = two columns)
    interiorPhotos: [
      { file: 'main-hall', label: 'Main Dining Hall', text: 'Long, bright hall with cushioned chairs and family tables.', size: 'big' },
      { file: 'window-booth', label: 'Window-side Booth', text: 'Private booth seating beside the big glass windows.' },
      { file: 'garden-view', label: 'Garden-view Tables', text: 'Tables for four overlooking the green outdoors.' },
      { file: 'long-tables', label: 'Long Family Tables', text: 'Rows of tables that join easily for big families.' },
      { file: 'group-dining', label: 'Group Dining', text: 'Booths and chairs together for get-togethers and parties.' },
      { file: 'booth-by-window', label: 'Booth by the Window', text: 'Cosy wooden booths with a view of the trees.' },
    ],
    dishImage: '/images/v2/dish-manjalpur.webp',
    name: 'Manjalpur',
    capacity: '100+',
    address: 'Shop No. FF 102/103, La Majesty Complex, near Anugrha Hospital, Near Tulsidham Char Rasta, Krupal Society, Manjalpur, Vadodara, Gujarat 390009',
    tag: 'Neighbourhood dining',
    wa: '919173350151',
    phone: '+91 91733 50151',
    mapQuery: 'Shop No. FF 102/103, La Majesty Complex, near Anugrha Hospital, Near Tulsidham Char Rasta, Krupal Society, Manjalpur, Vadodara, Gujarat 390009',
    reviewQuery: 'Kathiyawadi Village, La Majesty Complex, Manjalpur, Vadodara, Gujarat 390009',
  },
  {
    slug: 'waghodia',
    city: 'Vadodara',
    rating: '4.7',
    reviews: '2.5K',
    mapsUrl: 'https://www.google.com/maps?cid=18275055611768260576',
    cardImage: '/images/branches/waghodia/main-hall.webp',
    heroImage: '/images/branches/waghodia/main-hall.webp',
    heroPosition: 'center 50%',
    // Real Waghodia photos (size: 'big' = large tile, 'wide' = two columns)
    interiorPhotos: [
      { file: 'main-hall', label: 'Main Dining Hall', text: 'Warm lantern lighting, jaali screens and spacious seating.', size: 'big' },
      { file: 'lantern-interiors', label: 'Lantern-lit Interiors', text: 'Soft pendant lights and earthy, village-inspired decor.' },
      { file: 'family-seating', label: 'Family Seating', text: 'Comfortable sofas and tables for relaxed family meals.' },
      { file: 'jaali-booths', label: 'Jaali Partition Booths', text: 'Carved jaali partitions give every table its own space.', size: 'wide' },
      { file: 'booth-seating', label: 'Booth Seating', text: 'Long upholstered booths for families and groups.' },
      { file: 'cosy-corner', label: 'Cosy Corners', text: 'Quieter tables tucked under woven lanterns.' },
      { file: 'long-tables', label: 'Long Dining Tables', text: 'Tables that join together for big celebrations.' },
      { file: 'private-booth', label: 'Private Booth Corner', text: 'A semi-private booth framed by a carved jaali.' },
      { file: 'dining-area', label: 'Spacious Dining Area', text: 'Plenty of room between tables for easy movement.', size: 'wide' },
      { file: 'group-tables', label: 'Group Tables', text: 'Ready for birthdays, kitty parties and get-togethers.', mobileWide: true },
    ],
    dishImage: '/images/v2/dish-waghodia.webp',
    name: 'Waghodia',
    capacity: '140+',
    address: 'Eastern Arcade Complex, NH 08, beside Hariyali Banquet Hall, Vadodara, Gujarat 390019',
    tag: 'Grand family dining',
    wa: '919173569597',
    phone: '+91 91735 69597',
    mapQuery: 'Eastern Arcade Complex, NH 08, beside Hariyali Banquet Hall, Vadodara, Gujarat 390019',
    reviewQuery: 'Kathiyawadi Village, Eastern Arcade Complex, NH 08, Vadodara, Gujarat 390019',
  },
  {
    slug: 'bharuch',
    city: 'Gujarat',
    rating: '4.5',
    mapsUrl: 'https://www.google.com/maps?cid=12016890992992624301',
    cardImage: '/images/v2/loc-bharuch.webp',
    dishImage: '/images/v2/dish-bharuch.webp',
    name: 'Bharuch',
    capacity: '150+',
    address: 'Vadadla NH.NO. 48, Chokdi, Haldarva, Bharuch, Gujarat 392015',
    tag: 'Largest celebration space',
    wa: '919173707651',
    phone: '+91 91737 07651',
    mapQuery: 'Vadadla NH.NO. 48, Chokdi, Haldarva, Bharuch, Gujarat 392015',
    reviewQuery: 'Kathiyawadi Village, Vadadla NH.NO. 48, Chokdi, Haldarva, Bharuch, Gujarat 392015',
  },
  {
    slug: 'dwarka-gujarat',
    city: 'Gujarat',
    rating: '4.3',
    mapsUrl: 'https://www.google.com/maps?cid=1546581859228524345',
    cardImage: '/images/v2/loc-dwarka.webp',
    dishImage: '/images/v2/dish-dwarka.webp',
    name: 'Dwarka (Gujarat)',
    capacity: 'Open daily',
    address: 'Jodhabha Manek Rd, Choke, Dwarka, Gujarat 361335',
    tag: 'Near Dwarkadhish Temple',
    wa: '919173356617',
    phone: '+91 91733 56617',
    hours: '10:30 AM - 11:00 PM',
    mapQuery: 'Kathiyawadi Village, Jodhabha Manek Rd, Choke, Dwarka, Gujarat 361335',
    reviewQuery: 'Kathiyawadi Village, Jodhabha Manek Rd, Dwarka, Gujarat 361335',
    coordinates: '22.2401254,68.9684769',
  },
  {
    slug: 'new-jersey-usa',
    city: 'North Brunswick, USA',
    rating: '4.2',
    mapsUrl: 'https://www.google.com/maps?cid=13431076172699711000',
    cardImage: '/images/v2/loc-new-jersey.webp',
    dishImage: '/images/v2/dish-new-jersey.webp',
    name: 'New Jersey (USA)',
    capacity: 'Open daily',
    address: '1519 Finnegans Ln, North Brunswick Township, NJ 08902, United States',
    tag: 'Our USA restaurant',
    wa: '17323056549',
    phone: '+1 732-305-6549',
    hours: 'See Google listing for current hours',
    website: 'https://www.kathiyawadivillagenj.com',
    mapQuery: '1519 Finnegans Ln, North Brunswick Township, NJ 08902, United States',
    reviewQuery: 'Kathiyawadi Village, 1519 Finnegans Ln, North Brunswick Township, NJ 08902, United States',
  },
]

const city = (name, region, slug, landmark) => ({
  name,
  region,
  image: `/images/expansion/locations/${slug}.jpg`,
  landmark,
})

const expansionGroups = [
  {
    key: 'world',
    label: 'Planned: World',
    eyebrow: 'Future Plans - Not Yet Open',
    title: 'Where We Plan To Go Next',
    text: 'Our goal is to take the warmth and flavours of Gujarat to more countries. These are planned destinations, not open restaurants.',
    locations: [
      { name: 'Dubai', region: 'United Arab Emirates', image: '/images/expansion/dubai.jpg', landmark: 'Dubai skyline with Burj Khalifa' },
      { name: 'Kuala Lumpur', region: 'Malaysia', image: '/images/expansion/kuala-lumpur.jpg', landmark: 'Kuala Lumpur skyline with Petronas Twin Towers' },
      { name: 'Singapore', region: 'Singapore', image: '/images/expansion/singapore.jpg', landmark: 'Singapore Marina Bay skyline' },
      { name: 'Bangkok', region: 'Thailand', image: '/images/expansion/bangkok.jpg', landmark: 'Wat Arun temple in Bangkok, lit up at dusk' },
    ],
  },
  {
    key: 'india',
    label: 'Planned: India',
    eyebrow: 'Future Plans - Not Yet Open',
    title: 'Planned Cities Across India',
    text: 'Cities we aim to bring Kathiyawadi Village to next. These are plans, not open restaurants.',
    locations: [
      city('Ahmedabad', 'Gujarat', 'ahmedabad', 'Sidi Saiyyed Mosque in Ahmedabad'),
      city('Surat', 'Gujarat', 'surat', 'Surat city skyline'),
      city('Delhi', 'Delhi', 'delhi', 'India Gate in Delhi'),
      city('Gurgaon', 'Haryana', 'gurgaon', 'Cyber City skyline in Gurgaon'),
      city('Chandigarh', 'Chandigarh', 'chandigarh', 'Open Hand Monument in Chandigarh'),
      city('Ludhiana', 'Punjab', 'ludhiana', 'Ghanta Ghar in Ludhiana'),
      city('Gangtok', 'Sikkim', 'gangtok', 'Rumtek Monastery near Gangtok'),
      city('Jaipur', 'Rajasthan', 'jaipur', 'Hawa Mahal in Jaipur'),
      city('Mumbai', 'Maharashtra', 'mumbai', 'Gateway of India in Mumbai'),
      city('Pune', 'Maharashtra', 'pune', 'Shaniwar Wada in Pune'),
      city('Nasik', 'Maharashtra', 'nasik', 'Ramkund in Nasik'),
      city('Nagpur', 'Maharashtra', 'nagpur', 'Deekshabhoomi in Nagpur'),
      city('Indore', 'Madhya Pradesh', 'indore', 'Rajwada Palace in Indore'),
      city('Raipur', 'Chhattisgarh', 'raipur', 'Historic landmark in Raipur'),
      city('Hyderabad', 'Telangana', 'hyderabad', 'Charminar in Hyderabad'),
      city('Bangalore', 'Karnataka', 'bangalore', 'Vidhana Soudha in Bangalore'),
      city('Kolkata', 'West Bengal', 'kolkata', 'Victoria Memorial in Kolkata'),
      city('Chennai', 'Tamil Nadu', 'chennai', 'Kapaleeshwarar Temple in Chennai'),
      city('Coimbatore', 'Tamil Nadu', 'coimbatore', 'Adiyogi Shiva near Coimbatore'),
    ],
  },
  {
    key: 'gujarat',
    label: 'Planned: Gujarat',
    eyebrow: 'Future Plans - Not Yet Open',
    title: 'Planned Cities Across Gujarat',
    text: 'More of Gujarat we hope to serve soon. For open restaurants, see Our Locations.',
    locations: [
      city('Kutch', 'Gujarat', 'kutch', 'White Rann of Kutch'),
      city('Porbandar', 'Gujarat', 'porbandar', 'Kirti Mandir in Porbandar'),
      city('Jamnagar', 'Gujarat', 'jamnagar', 'Lakhota Lake in Jamnagar'),
      city('Junagadh', 'Gujarat', 'junagadh', 'Mahabat Maqbara in Junagadh'),
      city('Gir Somnath', 'Gujarat', 'gir-somnath', 'Somnath Temple in Gir Somnath'),
      city('Morbi', 'Gujarat', 'morbi', 'Historic architecture in Morbi'),
      city('Rajkot', 'Gujarat', 'rajkot', 'Watson Museum in Rajkot'),
      city('Amreli', 'Gujarat', 'amreli', 'Historic clock tower in Amreli'),
      city('Bhavnagar', 'Gujarat', 'bhavnagar', 'Takhteshwar Temple in Bhavnagar'),
      city('Botad', 'Gujarat', 'botad', 'Hanuman Temple in Salangpur, Botad'),
      city('Mehsana', 'Gujarat', 'mehsana', 'Sun Temple at Modhera, Mehsana'),
      city('Gandhinagar', 'Gujarat', 'gandhinagar', 'Akshardham in Gandhinagar'),
      city('Ahmedabad', 'Gujarat', 'ahmedabad', 'Sidi Saiyyed Mosque in Ahmedabad'),
      city('Anand', 'Gujarat', 'anand', 'Amul Dairy in Anand'),
      city('Kheda', 'Gujarat', 'kheda', 'Swaminarayan Mandir in Vadtal, Kheda'),
      city('Panchmahal', 'Gujarat', 'panchmahal', 'Champaner-Pavagadh in Panchmahal'),
      city('Narmada', 'Gujarat', 'narmada', 'Statue of Unity in Narmada'),
      city('Navsari', 'Gujarat', 'navsari', 'National Salt Satyagraha Memorial in Dandi, Navsari'),
    ],
  },
]

const menuSections = [
  {
    category: 'Beverages',
    items: ['Plain Chhas', 'Jeera Chhas', 'Masala Chhas', 'Sweet Lassi', 'Salted Lassi', 'Dry Fruit Lassi', 'Fresh Lime Soda', 'Packaged Drinking Water', 'Aerated / Soft Drinks'],
  },
  {
    category: 'Papad / Papdi',
    items: ['Roasted Papad', 'Fried Papad', 'Masala Papad', 'Cheese Masala Papad', 'Fried Papdi', 'Masala Papdi', 'French Fries', 'Peri Peri French Fries'],
  },
  {
    category: 'Salad & Raita',
    items: ['Curd', 'Boondi Raita', 'Green Salad', 'Vegetable Raita'],
  },
  {
    category: 'Karari Roomali',
    items: ['Karari Roomali', 'Peri Peri Karari', 'Cheese Karari', 'Peri Peri Cheese Karari'],
  },
  {
    category: 'Soup',
    items: ['Tomato Cream Soup', 'Veg Sweet Corn Soup', 'Veg Manchow Soup', 'Hot & Sour Soup', 'Lemon Coriander Soup'],
  },
  {
    category: 'Appetizers',
    items: [
      'Wagharelo Rotlo',
      'Kathiyawadi Ghughra',
      'Garlic Wagharelo Rotlo',
      'Cheese Ghughra',
      'Dal Dhokli',
      'Hara Bhara Kabab',
      'Paneer Tikka',
      'Haryali Paneer Tikka',
      'Zafrani Paneer Tikka',
      'Lasaniya Paneer Tikka',
      'Vegetable Manchurian - Dry/Gravy',
      'Tandoori Mushroom',
      'Vegetable Crispy',
      'Afghani Paneer Tikka',
      'Paneer Chilly - Dry/Gravy',
      'Vegetable Spring Roll',
      'Gobi Manchurian - Dry/Gravy',
      'Cheese Stick',
    ],
  },
  {
    category: 'Kathiyawad Ni Suvas',
    items: [
      'Lilli Dungri Sev',
      'Ringan Bharthu',
      'Kaju Gathiya',
      'Kathiyawadi Ghotala',
      'Dahi Tikhari',
      'Sev Dungri Tameta',
      'Sukki Bhaji',
      'Sev Tameta',
      'Sev Dungri',
      'Lasaniya Gathiya',
      'Lasaniya Sev',
      'Lasaniya Bataka',
      'Rajwadi Dhokli',
      'Bharela Ringan',
      'Papad Bhurji',
      'Bhindi Masala',
    ],
  },
  {
    category: 'Rajasthan Ni Mahek',
    items: ['Special Dal Bati Churma', 'Dal Bati', 'Rajasthani Dal', 'Dahi Bhindi', 'Besan Gatta', 'Extra Bati'],
  },
  {
    category: 'Indian Punjabi Tadka',
    items: [
      'Cheese Butter Masala',
      'Kaju Curry',
      'Paneer Tikka Masala',
      'Kofta Nargisi Do Pyaza',
      'Palak Paneer',
      'Kadai Paneer',
      'Paneer Kolhapuri',
      'Paneer Tawa Masala',
      'Paneer Butter Masala',
      'Paneer Toofani',
      'Paneer Bhurji',
      'Paneer Angara',
      'Malai Kofta',
      'Kaju Masala',
      'Vegetable Kadai',
      'Vegetable Kolhapuri',
      'Vegetable Makhanwala',
      'Vegetable Handi',
      'Vegetable Toofani',
      'Vegetable Hariyali',
      'Mushroom Masala',
    ],
  },
  {
    category: 'Chinese Cuisine',
    items: ['Veg Fried Rice', 'Hakka Noodles', 'Schezwan Noodles', 'Manchurian Noodles', 'Manchurian Fried Rice', 'Schezwan Fried Rice', 'Chilly Garlic Fried Rice', 'Vegetable In Hot Garlic Sauce'],
  },
  {
    category: 'Tawa Ni Roti',
    items: ['Plain Phulka', 'Butter Phulka', 'Butter Tawa Paratha', 'Biscuit Bhakhri', 'Assorted Kathiyawadi Roti / Rotlo Basket (Ghee)', 'Rotlo', 'Lasaniya Rotlo', 'Ghee Rotlo', 'Ghee Lasaniya Rotlo', 'Ghee', 'Desi Gud'],
  },
  {
    category: 'Tandoor Ni Roti',
    items: ['Plain Roti', 'Butter Roti', 'Missi Roti', 'Assorted Roti Basket (Butter)', 'Plain Naan / Kulcha / Paratha', 'Butter Naan / Kulcha / Paratha', 'Garlic Naan', 'Cheese Naan', 'Garlic Cheese Naan'],
  },
  {
    category: 'Khichdi / Kadhi',
    items: ['Plain Khichdi', 'Masala Khichdi', 'Rajwadi Khichdi', 'Punjabi Dal Khichdi', 'Gujarati Kadhi', 'Rajwadi Kadhi'],
  },
  {
    category: 'Rice / Biryani',
    items: ['Steam Rice', 'Jeera Rice', 'Vegetable Pulao', 'Veg Biryani', 'Hyderabadi Biryani', 'Handi Dum Biryani', 'Matka Dum Biryani'],
  },
  {
    category: 'Dal',
    items: ['Dal Fry', 'Dal Tadka', 'Dal Palak', 'Dal Makhani'],
  },
  {
    category: 'Sweet',
    items: ['Gulab Jamun (4 Nos)', 'Churma Ladoo', 'Desi Ghee Churma', 'Rotlo And Gor Churma', 'Fried Ice Cream'],
  },
  {
    category: 'Family Celebration Menus',
    items: [
      {
        name: 'Gujarati Unlimited',
        detail: 'Starter: Mix Bhajiya / Methi Gota / Besan Na Gota. Main course: Bhindi Masala / Ghiloda / Dudhi Chana / Ringan Bataka / Methi Ringan / Rasa Bataka / Dry Bataka. Kathor: Mug Masala / Rajma Masala / Chana Masala / Chowli Masala / Vaal Masala. Includes Gujarati daal bhaat, phulka, chhas, pickle, papad, kachumber, and one sweet.',
      },
      {
        name: 'Kathiyawadi Unlimited',
        detail: 'Starter: Wagharelo Rotlo or Dal Dhokli. Main course: Sev Tamata / Lasaniya Bataka / Ringan Bharthu / Rajwadi Dhokli / Dahi Gathiya / Sev Dungri. Includes roti choices, kadhi, khichdi, chhas, pickle, papad, kachumber, and one sweet.',
      },
      {
        name: 'Punjabi Unlimited',
        detail: 'Soup: Manchow / Hot & Sour / Tomato Soup / Veg Coriander. Starter: Hara Bhara Kabab / Manchurian / Veg Crispy / Corn Tikki. Main course: one paneer item and one veg item with roti, daal, rice, accompaniments, and one sweet.',
      },
    ],
  },
]

// Photo shown at the top of each menu category card
const menuImages = {
  Beverages: 'menu-beverages',
  'Papad / Papdi': 'menu-papad',
  'Salad & Raita': 'menu-salad-raita',
  'Karari Roomali': 'menu-karari',
  Soup: 'menu-soup',
  Appetizers: 'menu-appetizers',
  'Kathiyawad Ni Suvas': 'menu-kathiyawadi',
  'Rajasthan Ni Mahek': 'menu-rajasthani',
  'Indian Punjabi Tadka': 'menu-punjabi',
  'Chinese Cuisine': 'menu-chinese',
  'Tawa Ni Roti': 'menu-tawa-roti',
  'Tandoor Ni Roti': 'menu-tandoor-roti',
  'Khichdi / Kadhi': 'menu-khichdi-kadhi',
  'Rice / Biryani': 'menu-rice-biryani',
  Dal: 'menu-dal',
  Sweet: 'menu-sweet',
  'Family Celebration Menus': 'menu-thali',
}

const legalPages = {
  disclaimer: {
    eyebrow: 'Legal',
    title: 'Disclaimer',
    effectiveDate: '28 June 2026',
    intro: 'This website is owned and operated by Khodal Foods & Hospitality Pvt. Ltd. The information published here is shared in good faith for general informational purposes.',
    sections: [
      {
        heading: 'General Information',
        points: [
          'Menus, descriptions, offers, photos, and restaurant information are published for general guidance only.',
          'We try to keep every page accurate and up to date, but we do not guarantee completeness, reliability, or accuracy at all times.',
        ],
      },
      {
        heading: 'Menu, Pricing, and Food Information',
        points: [
          'Menu items, ingredients, portion sizes, pricing, and availability may vary by branch and may change without prior notice.',
          'Food photographs are for illustration only. Actual presentation can differ by location, season, and service format.',
          'Guests with allergies or dietary restrictions should inform the team before ordering.',
          'While reasonable precautions are taken, an allergen-free kitchen environment cannot be guaranteed because of shared equipment and preparation areas.',
        ],
      },
      {
        heading: 'Reservations and Service Availability',
        points: [
          'Submitting a reservation request does not guarantee confirmation.',
          'Reservations remain subject to table availability and operational requirements.',
          'Kathiyawadi Village may modify, reschedule, or cancel reservations when required for operations or guest safety.',
          'Temporary downtime caused by maintenance, connectivity issues, cybersecurity incidents, or force majeure may affect website access.',
        ],
      },
      {
        heading: 'Third-Party Links and Limitation of Liability',
        points: [
          'The website may link to third-party services such as Google Maps, Google Reviews, Facebook, Instagram, LinkedIn, WhatsApp, and online reservation platforms.',
          'We do not control third-party content, privacy practices, or service policies and are not responsible for what those services provide.',
          'Khodal Foods & Hospitality Pvt. Ltd. is not liable for direct, indirect, incidental, consequential, or special damages arising from website use, incorrect information, downtime, omissions, or reliance on third-party services.',
        ],
      },
      {
        heading: 'Intellectual Property and Updates',
        points: [
          'The logo, brand name, text, images, videos, graphics, icons, menu designs, trademarks, and website layout are the exclusive property of Khodal Foods & Hospitality Pvt. Ltd.',
          'Unauthorized copying, reproduction, modification, distribution, or commercial use is prohibited without prior written permission.',
          'This disclaimer may be updated at any time, and changes become effective when published on the website.',
        ],
      },
      {
        heading: 'Contact Information',
        points: [
          'Khodal Foods & Hospitality Pvt. Ltd.',
          'Kathiyawadi Village Restaurant, Sama-Savli Road, Vemali, Vadodara, Gujarat - 390024',
          'Phone: +91 99250 55330',
          'Email: info@kathiyawadivillage.com',
          'Website: www.kathiyawadivillage.com',
        ],
      },
    ],
  },
  privacy: {
    eyebrow: 'Legal',
    title: 'Privacy Policy',
    effectiveDate: '28 June 2026',
    intro: 'Kathiyawadi Village values your privacy and is committed to protecting the personal information you share with us through this website and our services.',
    sections: [
      {
        heading: 'Company Information',
        points: [
          'Company: Khodal Foods & Hospitality Pvt. Ltd.',
          'Restaurant Brand: Kathiyawadi Village',
          'Registered Address: Sama-Savli Road, Vemali, Vadodara, Gujarat - 390024, India',
          'Phone: +91 99250 55330',
          'Email: info@kathiyawadivillage.com',
        ],
      },
      {
        heading: 'Information We Collect',
        points: [
          'Name, mobile number, email address, reservation details, event booking details, franchise enquiry information, and feedback you voluntarily submit.',
          'Technical information such as IP address, browser details, device information, cookies, and general website usage data.',
        ],
      },
      {
        heading: 'How We Use Information',
        points: [
          'To manage table bookings, party orders, event enquiries, and customer support.',
          'To respond to franchise and business enquiries.',
          'To send confirmations, improve the website experience, support security and fraud prevention, and comply with legal obligations.',
          'To share promotional communication only where permitted or requested.',
        ],
      },
      {
        heading: 'Cookies and Sharing',
        points: [
          'Cookies may be used to remember preferences, improve performance, analyze traffic, and enhance user experience. You can disable them in your browser settings.',
          'We use the Meta Pixel and Meta Conversions API to measure our Facebook and Instagram advertising. When you submit an enquiry, a hashed (encrypted) version of your mobile number, first name and city may be shared with Meta only to measure and improve our ads. We also record which ad, website or search brought you to our site.',
          'We do not sell, rent, or trade personal information.',
          'Information may be shared only with trusted service providers, when required by law, to protect legal rights, or as part of a business restructuring if applicable.',
        ],
      },
      {
        heading: 'Security, Third Parties, and Children',
        points: [
          'Administrative, technical, and physical safeguards are used to protect personal information, though no internet transmission method is completely secure.',
          'Third-party services such as Google Maps, Google Reviews, WhatsApp, Instagram, Facebook, LinkedIn, reservation tools, or payment providers maintain their own policies.',
          'This website is not intended for children under 13, and we do not knowingly collect personal information from children.',
        ],
      },
      {
        heading: 'Your Rights',
        points: [
          'You may request access to your information, correction of inaccurate details, deletion of data, withdrawal of marketing consent, or information about stored personal data.',
          'Requests can be made using the contact details below.',
        ],
      },
      {
        heading: 'Policy Updates and Contact',
        points: [
          'This privacy policy may be updated at any time. Revised versions will be published with the updated effective date.',
          'Contact: Khodal Foods & Hospitality Pvt. Ltd., Kathiyawadi Village Restaurant, Sama-Savli Road, Vemali, Vadodara, Gujarat - 390024',
          'Phone: +91 99250 55330',
          'Email: info@kathiyawadivillage.com',
          'Website: www.kathiyawadivillage.com',
        ],
      },
    ],
  },
  terms: {
    eyebrow: 'Legal',
    title: 'Terms & Conditions',
    effectiveDate: '28 June 2026',
    intro: 'These terms govern the use of the Kathiyawadi Village website and services, including reservations, enquiries, online interactions, and restaurant information.',
    sections: [
      {
        heading: 'Acceptance and Website Usage',
        points: [
          'By using this website, you confirm that you have read, understood, and agreed to these terms.',
          'The website must be used only for lawful purposes.',
          'Users must not attempt unauthorized access, upload malicious code, misrepresent their identity, or copy and distribute website content without permission.',
        ],
      },
      {
        heading: 'Reservations, Orders, and Menu Information',
        points: [
          'Reservations are subject to availability and may be modified or cancelled due to operational requirements.',
          'Guests are expected to arrive on time. Delays may affect the reservation based on availability.',
          'Menu items, offers, ingredients, and availability may vary by branch and may change without prior notice.',
          'Food images are for illustration only and may differ from actual presentation.',
          'Estimated order preparation or delivery times are approximate and may vary due to operations, traffic, weather, or festivals.',
        ],
      },
      {
        heading: 'Payments and Intellectual Property',
        points: [
          'Payments for applicable website services must be completed successfully before confirmation.',
          'Kathiyawadi Village does not store debit card, credit card, UPI, or banking credentials.',
          'The website content, including the logo, brand name, text, images, videos, graphics, icons, menu design, and website design, is the exclusive property of Khodal Foods & Hospitality Pvt. Ltd.',
          'Unauthorized copying, reproduction, or commercial use is prohibited.',
        ],
      },
      {
        heading: 'Customer Conduct and Liability',
        points: [
          'Service may be refused in cases of abusive language, threatening behaviour, harassment, illegal activities, or damage to property.',
          'Guests should inform staff about allergies or dietary restrictions before ordering.',
          'While precautions are taken, an allergen-free kitchen cannot be guaranteed.',
          'Khodal Foods & Hospitality Pvt. Ltd. is not liable for technical interruptions, third-party failures, delays caused by unforeseen circumstances, or losses arising from misuse of the website.',
        ],
      },
      {
        heading: 'Third Parties, Privacy, and Updates',
        points: [
          'The website may link to external services such as Google Maps, Google Reviews, Instagram, Facebook, LinkedIn, and WhatsApp.',
          'Use of the website is also governed by the Privacy Policy.',
          'These terms may be updated without prior notice, and changes become effective when published.',
        ],
      },
      {
        heading: 'Governing Law and Contact',
        points: [
          'These terms are governed by the laws of India.',
          'Any disputes relating to website use or services will be subject to the competent courts of Vadodara, Gujarat.',
          'Contact: Khodal Foods & Hospitality Pvt. Ltd., Kathiyawadi Village Restaurant, Sama-Savli Road, Vemali, Vadodara, Gujarat - 390024',
          'Phone: +91 99250 55330',
          'Email: info@kathiyawadivillage.com',
          'Website: www.kathiyawadivillage.com',
        ],
      },
    ],
  },
}

const whatsapp = (text, number = WA, { lead = false } = {}) => {
  if (!lead) trackClick('whatsapp_click', window.location.pathname)
  window.open(`https://wa.me/${number}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer')
}

// A branch can set `coordinates` (exact pin) and `mapsUrl` (its Google listing);
// otherwise Google Maps searches by address text.
const telLink = number => `tel:${number.replace(/[\s-]/g, '')}`

const directionsLink = branch =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(branch.coordinates || branch.mapQuery || branch.address)}`

const reviewsLink = branch =>
  branch.mapsUrl ||
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.reviewQuery || branch.mapQuery || branch.address)}`

const allReviewsLink = 'https://www.google.com/maps/search/?api=1&query=Kathiyawadi%20Village%20Multi%20Cuisine%20Restaurant'

const capacityLabel = branch => (branch.capacity.includes('+') ? `${branch.capacity} Guests` : branch.capacity)
const todayValue = () => {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
const displayTime = value => {
  const [hour, minute] = value.split(':').map(Number)
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`
}

// Each page gets its own title, Google description and canonical address
const siteUrl = 'https://www.kathiyawadivillage.com'

function usePageMeta({ title, description, noindex = false }) {
  const { pathname } = useLocation()
  useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/'
    const url = siteUrl + (path === '/' ? '/' : path)
    const set = (selector, create, attr, value) => {
      let el = document.head.querySelector(selector)
      if (!el) { el = create(); document.head.appendChild(el) }
      el.setAttribute(attr, value)
    }
    const meta = (key, name) => () => Object.assign(document.createElement('meta'), { [key]: name })
    document.title = title
    set('meta[name="description"]', meta('name', 'description'), 'content', description)
    set('meta[property="og:title"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:title'); return m }, 'content', title)
    set('meta[property="og:description"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:description'); return m }, 'content', description)
    set('meta[property="og:url"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:url'); return m }, 'content', url)
    set('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', url)
    set('meta[name="robots"]', meta('name', 'robots'), 'content', noindex ? 'noindex, nofollow' : 'index, follow')
  }, [pathname, title, description, noindex])
}

// Ad source + Meta Pixel + page views / clicks for the Owner Dashboard
let trackingStarted = false
function Tracker() {
  const { pathname } = useLocation()
  if (!trackingStarted) {
    trackingStarted = true
    captureAttribution()
    initPixel()
    watchLinkClicks()
  }
  useEffect(() => {
    trackPageView(pathname)
  }, [pathname])
  return null
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    // Braces matter: newer browsers return a Promise from scrollTo, and React
    // would try to call a returned value as a cleanup function and crash.
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function Header() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const close = () => setOpen(false)

  return (
    <header className={`header ${scrolled ? 'scrolled' : ''}`}>
      <div className="topline">
        <span>From Gujarat To The World</span>
        <div className="top-contact">
          <a href={`tel:${phone}`}><Phone size={12} /> {phone}</a>
          <Link className="country" to={usaLocationPath}>
            <Globe2 size={13} /> India - USA <ChevronDown size={12} />
          </Link>
        </div>
      </div>
      <div className="nav-wrap">
        <Link to="/" className="brand" onClick={close}>
          <img src="/images/kathiyawadi-village-logo-cropped.png" alt="Kathiyawadi Village - Multi Cuisine Restaurant" />
        </Link>
        <nav className={open ? 'nav open' : 'nav'}>
          <NavLink to="/" onClick={close}>Home</NavLink>
          <NavLink to="/about" onClick={close}>Our Story</NavLink>
          <div className="nav-group">
            <button type="button">Locations <ChevronDown /></button>
            <div className="nav-dropdown location-dropdown">
              {branches.map(branch => (
                <Link key={branch.slug} to={`/locations/${branch.slug}`} onClick={close}>
                  <MapPin />
                  <span><b>{branch.name}</b><small>{branch.address}</small></span>
                </Link>
              ))}
              <Link className="dropdown-all" to="/locations" onClick={close}>
                View all locations <ArrowRight />
              </Link>
            </div>
          </div>
          <NavLink to="/menu" onClick={close}>Menu</NavLink>
          <NavLink to="/party-orders" onClick={close}>Celebrations</NavLink>
          <NavLink to="/franchise" onClick={close}>Franchise</NavLink>
          <div className="nav-group more">
            <button type="button">More <ChevronDown /></button>
            <div className="nav-dropdown">
              <Link to="/careers" onClick={close}>Careers</Link>
              <Link to="/contact" onClick={close}>Contact Us</Link>
            </div>
          </div>
          <div className="mobile-nav-actions">
            <button type="button" onClick={() => whatsapp('Hello Kathiyawadi Village, I would like to know more.')}>
              <FaWhatsapp /> WhatsApp Us
            </button>
            <a href="/#booking" onClick={close}>Book A Table</a>
          </div>
        </nav>
        <div className="nav-actions">
          <button className="whatsapp-btn" type="button" onClick={() => whatsapp('Hello Kathiyawadi Village, I would like to know more.')}>
            <FaWhatsapp /> WhatsApp
          </button>
          <a className="book-btn" href="/#booking">Book A Table <ArrowRight /></a>
        </div>
        <button className="menu-toggle" type="button" aria-label="Toggle navigation" onClick={() => setOpen(!open)}>
          {open ? <X /> : <MenuIcon />}
        </button>
      </div>
    </header>
  )
}

function Footer() {
  // On a location page, the phone bottom bar contacts that branch directly
  const { pathname } = useLocation()
  const currentBranch = branches.find(branch => pathname.replace(/\/$/, '') === `/locations/${branch.slug}`)
  const footerHighlights = [
    [Users, customerCount, 'Happy Guests'],
    [Award, '100%', 'Pure Vegetarian'],
    [Heart, 'Family', 'Friendly'],
    [CalendarDays, 'Party & Event', 'Bookings'],
    [MapPin, 'Spacious', 'Parking'],
  ]

  return (
    <>
      <section className="footer-cta">
        <div><span>Come hungry. Leave with a story.</span><h2>How can we welcome you?</h2></div>
        <div>
          <a href="/#booking"><Utensils /> Book A Table</a>
          <Link to="/party-orders"><CalendarDays /> Plan An Event</Link>
          <Link to="/franchise"><Building2 /> Franchise With Us</Link>
        </div>
      </section>
      <footer>
        <div className="footer-main">
          <div className="footer-brand-panel">
            <div className="footer-brand-card">
              <img src="/images/kathiyawadi-village-logo-cropped.png" alt="Kathiyawadi Village - Multi Cuisine Restaurant" />
              <p>From Gujarat To The World</p>
              <small>Serving authentic Kathiyawadi hospitality with timeless recipes, warm service, and family-style dining experiences.</small>
            </div>
          </div>
          <div className="footer-links">
            <h4>Explore</h4>
            <Link to="/about">Our Story</Link>
            <Link to="/menu">Menu</Link>
            <Link to="/locations">All Locations</Link>
            <Link to="/careers">Careers</Link>
            <Link to="/contact">Contact Us</Link>
          </div>
          <div className="footer-links">
            <h4>Locations</h4>
            {branches.map(branch => (
              <a
                href={directionsLink(branch)}
                target="_blank"
                rel="noreferrer"
                key={branch.slug}
                aria-label={`Open ${branch.name} in Google Maps`}
                title={`Open ${branch.name} in Google Maps`}
              >
                {branch.name} <ArrowRight />
              </a>
            ))}
          </div>
          <div className="footer-contact">
            <h4>Contact Us</h4>
            <a href={`tel:${phone}`}><Phone /> <span><b>{phone}</b><small>Central reservations</small></span></a>
            <a href={`mailto:${email}`}><Mail /> <span><b>{email}</b><small>General enquiries</small></span></a>
            <p><Clock3 /><span><b>{hours}</b><small>Open every day</small></span></p>
            <p><MapPin /><span><b>Vadodara, Gujarat</b><small>Khodal Foods & Hospitality Pvt. Ltd.</small></span></p>
          </div>
          <div className="footer-community">
            <h4>Follow Us</h4>
            <div className="socials">
              <a aria-label="Facebook" href="https://www.facebook.com/people/Kathiyawadi-village/61577657022329/" target="_blank" rel="noreferrer"><FaFacebookF /></a>
              <a aria-label="Instagram" href={instagramUrl} target="_blank" rel="noreferrer"><FaInstagram /></a>
              <a aria-label="LinkedIn" href="https://in.linkedin.com/in/kathiyawadi-village-025b37322" target="_blank" rel="noreferrer"><FaLinkedinIn /></a>
            </div>
            <a className="google-rating" href={allReviewsLink} target="_blank" rel="noreferrer">
              <span className="google-mark">G</span>
              <span><b>Google</b><small>Read our real reviews<br />for every branch</small></span>
              <ExternalLink aria-hidden="true" size={16} />
            </a>
          </div>
        </div>
        <div className="footer-highlights">
          {footerHighlights.map(([Icon, title, text]) => (
            <div key={`${title}-${text}`}>
              <Icon />
              <span><b>{title}</b><small>{text}</small></span>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <span>© 2026 Khodal Foods & Hospitality Pvt. Ltd. All Rights Reserved. (MAYANK PRAVINCHANDRA BRAHMBHATT)</span>
          <div>
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/terms-and-conditions">Terms & Conditions</Link>
            <Link to="/disclaimer">Disclaimer</Link>
            <Link to="/sitemap">Sitemap</Link>
          </div>
          <small>Authentic hospitality, one plate at a time.</small>
        </div>
        <div className="developer-credit">
          Designed &amp; Developed by
          <a href="https://apfpsolutions.com/" target="_blank" rel="noreferrer">APFP Universal</a>
        </div>
      </footer>
      <div className="mobile-bar">
        <a href={telLink(currentBranch?.phone || phone)}><Phone />Call</a>
        <Link to="/locations"><MapPin />Directions</Link>
        <button type="button" onClick={() => whatsapp(currentBranch ? `Hello Kathiyawadi Village ${currentBranch.name}, I would like to enquire.` : 'Hello, I would like to enquire.', currentBranch?.wa)}><FaWhatsapp />WhatsApp</button>
        <a href="/#booking"><Utensils />Book</a>
      </div>
    </>
  )
}

function SectionTitle({ eyebrow, title, text, light = false }) {
  return <div className={`section-title ${light ? 'light' : ''}`}><span>{eyebrow}</span><h2>{title}</h2>{text && <p>{text}</p>}</div>
}

function ExpansionCarousel() {
  const trackRef = useRef(null)
  const [activeKey, setActiveKey] = useState('world')
  const group = expansionGroups.find(item => item.key === activeKey) || expansionGroups[0]
  const selectGroup = key => {
    setActiveKey(key)
    trackRef.current?.scrollTo({ left: 0, behavior: 'smooth' })
  }
  const slide = direction => {
    trackRef.current?.scrollBy({
      left: direction * Math.min(trackRef.current.clientWidth * 0.8, 760),
      behavior: 'smooth',
    })
  }

  return (
    <section className="world section-pad">
      <div className="expansion-tabs" role="tablist" aria-label="Expansion regions">
        {expansionGroups.map(item => (
          <button
            key={item.key}
            className={item.key === activeKey ? 'active' : ''}
            type="button"
            role="tab"
            aria-selected={item.key === activeKey}
            onClick={() => selectGroup(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="world-heading">
        <SectionTitle light eyebrow={group.eyebrow} title={group.title} text={group.text} />
        <div className="carousel-controls" aria-label="Expansion locations carousel controls">
          <button type="button" onClick={() => slide(-1)} aria-label="Previous locations"><ChevronLeft /></button>
          <button type="button" onClick={() => slide(1)} aria-label="Next locations"><ChevronRight /></button>
        </div>
      </div>
      <div className="expansion-track" ref={trackRef}>
        {group.locations.map((city, index) => (
          <article className="expansion-card" key={city.name}>
            <div className={`expansion-image expansion-image-${index + 1}`}>
              <img src={city.image} alt={city.landmark} loading="lazy" />
            </div>
            <h3>{city.name}</h3>
            <p>{city.region}</p>
          </article>
        ))}
      </div>
      <div className="carousel-meta">
        <p className="carousel-hint">Planned locations - not yet open. Swipe or use the arrows to explore.</p>
      </div>
    </section>
  )
}

// Stops a second tap on "Send" from saving the same lead twice
function useSendLock(ms = 8000) {
  const [sent, setSent] = useState(false)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const lock = () => {
    setSent(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setSent(false), ms)
  }
  return [sent, lock]
}

function BookingForm({ event = false, initialLocation = 'Sama' }) {
  const [sent, lockSend] = useSendLock()
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name: '',
    mobile: '',
    location: initialLocation,
    date: '',
    time: '',
    guests: '',
    request: '',
    eventType: 'Birthday Party',
  })
  const set = e => {
    setError('')
    setForm({ ...form, [e.target.name]: e.target.value })
  }
  const selectedDate = form.date ? new Date(`${form.date}T12:00:00`) : null
  const isWeekend = selectedDate && [0, 6].includes(selectedDate.getDay())

  const submit = e => {
    e.preventDefault()
    if (sent) return
    if (form.date < todayValue()) {
      setError('Please choose today or a future date.')
      return
    }
    if (!event && !bookingSlots.includes(form.time)) {
      setError(`Please select a valid booking time during ${hours}.`)
      return
    }

    lockSend()
    const branch = branches.find(item => item.name === form.location) || branches[0]
    const lead = {
      id: `KV-${Date.now()}`,
      type: event ? 'Event & Catering' : 'Table Booking',
      createdAt: new Date().toISOString(),
      name: form.name,
      mobile: form.mobile,
      location: form.location,
      eventType: event ? form.eventType : '',
      guests: form.guests,
      date: form.date,
      time: event ? '' : form.time,
      request: form.request || 'None',
      status: 'new',
    }
    persistLead(lead)

    whatsapp(
      `${event ? 'New Event & Catering Enquiry' : 'New Table Booking Inquiry'}\n\n` +
      `Lead ID: ${lead.id}\n` +
      `Name: ${form.name}\n` +
      `Mobile: ${form.mobile}\n` +
      `${event ? `Event: ${form.eventType}\n` : ''}` +
      `Branch: ${form.location}\n` +
      `Guests: ${form.guests}\n` +
      `Date: ${form.date}\n` +
      `${event ? '' : `Time: ${displayTime(form.time)}\n`}` +
      `Special Request: ${form.request || 'None'}\n\n` +
      `Restaurant Timing: ${hours}\n` +
      weekendNote,
      branch.wa,
      { lead: true },
    )
  }

  return (
    <form className="booking-form" onSubmit={submit}>
      <label><span>Name</span><input required name="name" value={form.name} onChange={set} placeholder="Your full name" /></label>
      <label><span>Mobile Number</span><input required name="mobile" value={form.mobile} onChange={set} placeholder="+91 98765 43210" /></label>
      {event && (
        <label>
          <span>Event Type</span>
          <select name="eventType" value={form.eventType} onChange={set}>
            <option>Birthday Party</option>
            <option>Anniversary Party</option>
            <option>Corporate Event</option>
            <option>Wedding Catering</option>
            <option>Outdoor Catering</option>
          </select>
        </label>
      )}
      <label>
        <span>Location</span>
        <select name="location" value={form.location} onChange={set}>
          {branches.map(branch => <option key={branch.slug}>{branch.name}</option>)}
        </select>
      </label>
      <label><span>Date</span><input required type="date" min={todayValue()} name="date" value={form.date} onChange={set} /></label>
      {!event && (
        <label>
          <span>Time</span>
          <select required name="time" value={form.time} onChange={set}>
            <option value="">Select a valid time</option>
            <optgroup label="Lunch: 11:00 AM - 3:00 PM">
              {bookingSlots.slice(0, 8).map(slot => <option value={slot} key={slot}>{displayTime(slot)}</option>)}
            </optgroup>
            <optgroup label="Dinner: 7:00 PM - 11:00 PM">
              {bookingSlots.slice(8).map(slot => <option value={slot} key={slot}>{displayTime(slot)}</option>)}
            </optgroup>
          </select>
        </label>
      )}
      <label><span>Guests</span><input required type="number" name="guests" value={form.guests} onChange={set} placeholder="e.g. 6" /></label>
      <label className="wide"><span>Special Request</span><input name="request" value={form.request} onChange={set} placeholder="Birthday, high chair, dietary note..." /></label>
      {error && <p className="booking-error wide" role="alert">{error}</p>}
      <p className={`booking-note wide ${isWeekend ? 'weekend-warning' : ''}`}><Clock3 size={15} /> Timing: {hours}. {weekendNote}</p>
      <button className="btn solid wide" type="submit" disabled={sent}>{sent ? <>Sent ✓ - please complete it on WhatsApp</> : <><FaWhatsapp /> Send on WhatsApp <ArrowRight size={17} /></>}</button>
    </form>
  )
}

function Home() {
  usePageMeta({ title: "Kathiyawadi Village | Pure Veg Kathiyawadi Restaurant in Vadodara", description: "Pure vegetarian Kathiyawadi, Gujarati, Punjabi and Chinese family dining at 7 branches in Vadodara, Bharuch, Dwarka and New Jersey. Book a table, plan a party or order catering." })
  const heroVideoRef = useRef(null)
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncPlayback = () => {
      if (!heroVideoRef.current) return
      if (reducedMotion.matches) {
        heroVideoRef.current.pause()
      } else {
        heroVideoRef.current.play().catch(() => {})
      }
    }
    syncPlayback()
    reducedMotion.addEventListener('change', syncPlayback)
    return () => reducedMotion.removeEventListener('change', syncPlayback)
  }, [])

  return (
    <main>
      <section className="hero">
        <video
          ref={heroVideoRef}
          className="hero-video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster="/images/sev-tameta-hero-poster.jpg"
          aria-hidden="true"
        >
          <source src="/videos/sev-tameta-hero.mp4" type="video/mp4" />
        </video>
        <div className="hero-content">
          <span className="eyebrow">Pure Vegetarian - Since 2014</span>
          <h1>Authentic Kathiyawadi <em>Flavours, Made Fresh.</em></h1>
          <p>From the first sizzle to the final serving, experience tradition prepared with passion and welcomed with genuine hospitality.</p>
          <div className="hero-actions">
            <a className="btn gold" href="#booking">Book Your Table <ArrowRight size={18} /></a>
            <Link className="btn glass" to="/locations">Explore Locations</Link>
          </div>
          <div className="hero-proof">
            <div><b>100%</b><span>Pure Vegetarian</span></div>
            <div><b>{customerCount}</b><span>{customerServedLabel}</span></div>
            <div><b>7</b><span>Locations</span></div>
          </div>
        </div>
        <div className="hero-note"><Star fill="currentColor" /><span>Made with tradition.<br /><b>Served with heart.</b></span></div>
      </section>

      <section id="booking" className="booking-section">
        <div className="booking-intro">
          <span className="eyebrow">Your table awaits</span>
          <h2>Reserve a memorable meal.</h2>
          <p>Choose your nearest Kathiyawadi Village and we will confirm your table personally on WhatsApp.</p>
          <div className="mini-trust"><Phone size={17} /><span>Need help? Call <b>{phone}</b></span></div>
        </div>
        <BookingForm />
      </section>

      <section className="signature">
        <div className="signature-image">
          <img src="/images/kv/village-feast.webp" alt="Kathiyawadi Village signature paneer sabji with naan" width="1024" height="1280" />
          <div className="dish-badge"><span>Must try</span><b>Village Feast</b></div>
        </div>
        <div className="signature-copy">
          <SectionTitle light eyebrow="Our signature dishes" title="Flavours that feel like home." text="Slow-cooked traditions, bold spices and recipes carried forward with care." />
          <div className="dish-list">
            {['Rajwadi Kaju Gathiya', 'Kathiyawadi Ghotalo', 'Garlic Wagharelo Rotlo', 'Ringan No Olo', 'Sev Tameta', 'Churma Ladoo'].map((dish, index) => (
              <div key={dish}><span>0{index + 1}</span><b>{dish}</b></div>
            ))}
          </div>
          <Link className="text-link light" to="/menu">Explore our smart menu <ArrowRight /></Link>
        </div>
      </section>

      <section className="chef-section">
        <div className="chef-portrait">
          <div className="chef-icon"><ChefHat /></div>
          <div>
            <span>Recommended by our master chef</span>
            <h3>A plate should nourish the heart before it reaches the table.</h3>
            <p>Our chefs balance traditional village recipes with the refinement and consistency a modern family restaurant deserves.</p>
          </div>
        </div>
        <div className="chef-menu">
          <span className="eyebrow">Chef's Recommendations</span>
          {['Chef Special Paneer Handi', 'Matka Paneer', 'Rajwadi Kaju Curry', 'Kathiyawadi Special Ghotalo', 'Special Punjabi Combo'].map((dish, index) => (
            <div key={dish}><b>{dish}</b><span>{index === 3 ? 'House Signature' : 'Chef Special'}</span></div>
          ))}
        </div>
      </section>

      <Stats />
      <WhyChooseUs />
      <InstagramReels />

      <section className="story-split">
        <div className="story-copy">
          <SectionTitle eyebrow="Khodal Foods & Hospitality" title="Rooted in Gujarat. Ready for the world." text="What began as a belief in warm, honest hospitality has grown into a family of restaurant experiences trusted by thousands." />
          <div className="story-points">
            <div><b>Our Vision</b><p>To make authentic Gujarati hospitality loved across borders.</p></div>
            <div><b>Our Mission</b><p>Consistent food, heartfelt service, and memorable spaces.</p></div>
          </div>
          <Link className="btn outline" to="/about">Discover Our Journey <ArrowRight size={17} /></Link>
        </div>
        <div className="founder-card">
          <Quote />
          <p>"Our goal is to bring authentic Kathiyawadi hospitality to every family across India and around the world."</p>
          <div><b>The Founder</b><span>Khodal Foods & Hospitality Pvt. Ltd.</span></div>
        </div>
      </section>

      <section className="events section-pad">
        <SectionTitle eyebrow="Real People. Real Experiences." title="Made for moments worth remembering." />
        <div className="event-grid">
          {[
            ['Birthday Celebrations', 'Delicious food and memorable moments.'],
            ['Anniversary Celebrations', 'Create warm memories with loved ones.'],
            ['Corporate Gatherings', 'Ideal for meetings and team events.'],
            ['Indoor & Outdoor Catering', 'Professional hospitality for every function.'],
          ].map((item, index) => (
            <div className={`event-card e${index + 1}`} key={item[0]}><span>0{index + 1}</span><h3>{item[0]}</h3><p>{item[1]}</p></div>
          ))}
        </div>
        <Link className="btn solid center-btn" to="/party-orders">Plan Your Event <ArrowRight size={17} /></Link>
      </section>

      <Reviews />
      <HappyGuests />
      <LocationsPreview />

      <section className="opportunity">
        <div>
          <span className="eyebrow">Franchise Opportunity</span>
          <h2>Take authentic hospitality to your city.</h2>
          <p>Join a growing restaurant brand with a proven support system, trusted recipes, operational guidance, and ambitious expansion plans.</p>
          <Link to="/franchise" className="btn gold">Become A Franchise Partner <ArrowRight size={17} /></Link>
        </div>
        <div className="growth-card">
          <TrendingUp />
          <b>Built to grow, together.</b>
          <span>Brand - Training - Operations - Marketing</span>
        </div>
      </section>

      <ExpansionCarousel />
      <Gallery />
    </main>
  )
}

function Stats() {
  return (
    <section className="stats photo-bg" style={{ '--bg': "url('/images/v2/stats-bg.webp')" }}>
      {[
        [customerCount, customerServedLabel],
        ['2014', 'Serving Since'],
        ['7', 'Locations'],
        ['100%', 'Pure Vegetarian'],
      ].map(item => <div key={item[1]}><strong>{item[0]}</strong><span>{item[1]}</span></div>)}
    </section>
  )
}

function RatingStars({ rating, size = 16 }) {
  const row = [1, 2, 3, 4, 5].map(n => <Star key={n} size={size} fill="currentColor" strokeWidth={0} />)
  return (
    <span className="rating-stars" role="img" aria-label={`${rating} out of 5 stars`}>
      <span className="stars-empty">{row}</span>
      <span className="stars-full" style={{ width: `${(Number(rating) / 5) * 100}%` }}>{row}</span>
    </span>
  )
}

function Reviews() {
  return (
    <section className="google-ratings section-pad">
      <div className="google-ratings-intro">
        <SectionTitle eyebrow="Google Ratings" title="Rated by our guests." text="Choose a branch to read its reviews on Google." />
        <small>Ratings from Google, checked {ratingsCheckedOn}.</small>
      </div>
      <div className="google-ratings-list">
        {branches.map(branch => (
          <a key={branch.slug} href={reviewsLink(branch)} target="_blank" rel="noreferrer">
            <strong>{branch.rating}</strong>
            <span className="google-ratings-branch"><b>{branch.name}</b><span className="google-ratings-score"><RatingStars rating={branch.rating} />{branch.reviews && <small>{branch.reviews} reviews</small>}</span></span>
            <span className="google-ratings-link">Read reviews <ExternalLink size={14} /></span>
          </a>
        ))}
      </div>
    </section>
  )
}

function HappyGuests() {
  const photos = ['guest-1', 'guest-2-family', 'guest-3', 'guest-4', 'guest-5', 'guest-6', 'guest-7', 'guest-8'].map(name => `/images/v2/${name}.webp`)
  return (
    <section className="happy-guests section-pad">
      <div className="section-head-row">
        <SectionTitle eyebrow="Our Happy Guests" title={`${customerCount} smiles and counting.`} text="Birthdays, kitty parties, family dinners and big celebrations - real moments from our guests." />
        <Link className="text-link" to="/party-orders">Plan your celebration <ArrowRight /></Link>
      </div>
      <div className="guest-wall">
        {photos.map((src, index) => (
          <figure key={src} className={`guest-photo g${index + 1}`}>
            <img src={src} alt="Happy guests celebrating at Kathiyawadi Village" loading="lazy" />
          </figure>
        ))}
      </div>
    </section>
  )
}

function InstagramReels() {
  const reels = [
    ['/videos/reels/reel-1.mp4', 'Kathiyawadi Village food reel 1'],
    ['/videos/reels/reel-2.mp4', 'Kathiyawadi Village food reel 2'],
    ['/videos/reels/reel-3.mp4', 'Kathiyawadi Village ambience reel'],
    ['/videos/reels/reel-4.mp4', 'Kathiyawadi Village rotla reel'],
  ]

  return (
    <section className="instagram-reels section-pad">
      <div className="section-head-row">
        <SectionTitle eyebrow="From Our Instagram" title="Fresh from the Village." text="Flavours, celebrations, and warm moments from Kathiyawadi Village." />
        <a className="text-link" href={instagramUrl} target="_blank" rel="noreferrer">Follow on Instagram <FaInstagram /></a>
      </div>
      <div className="reels-grid">
        {reels.map(([src, title]) => (
          <article className="reel-card" key={src}>
            <video className="reel-video" src={src} title={title} muted loop playsInline controls preload="metadata" />
          </article>
        ))}
      </div>
    </section>
  )
}

function WhyChooseUs() {
  const features = [
    [ChefHat, 'Authentic Taste', 'Traditional Kathiyawadi flavours prepared with care, balance, and rich regional character.'],
    [Award, 'Quality Ingredients', 'Fresh ingredients and careful preparation keep every dish honest, vibrant, and satisfying.'],
    [Users, 'Family Friendly', 'Comfortable seating, warm service, and a setting that works beautifully for every generation.'],
    [Heart, 'Hygienic & Safe', 'Clean kitchens, careful handling, and service standards your family can feel good about.'],
    [Star, 'Excellent Service', 'Attentive staff, timely support, and a hospitality-first experience from entry to dessert.'],
    [Utensils, 'Great Ambience', 'Thoughtful interiors and a lively, welcoming atmosphere that makes every meal feel special.'],
  ]

  return (
    <section className="why-family section-pad">
      <div className="why-family-copy">
        <span className="eyebrow">Why Family</span>
        <h2>Choose Our Restaurant</h2>
        <p>Good food, warm hospitality, and memorable moments - that's what families remember every time they visit Kathiyawadi Village.</p>
        <div className="why-family-image">
          <img src="/images/kv/saffron-rice.webp" alt="Saffron rice with soup and paneer at Kathiyawadi Village" width="1024" height="1280" loading="lazy" />
        </div>
      </div>
      <div className="why-family-grid">
        {features.map(([Icon, title, text]) => (
          <article className="why-family-card" key={title}>
            <div className="why-family-icon"><Icon /></div>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

function LocationsPreview() {
  return (
    <section className="locations section-pad">
      <div className="section-head-row">
        <SectionTitle eyebrow="Our Locations" title="Your nearest Village is ready." text="Seven welcoming destinations. One standard of heartfelt hospitality." />
        <Link className="text-link" to="/locations">View all locations <ArrowRight /></Link>
      </div>
      <div className="location-grid">
        {branches.map(branch => (
          <article className="location-card" key={branch.slug}>
            <div className="location-visual" style={branch.cardImage ? { backgroundImage: `linear-gradient(135deg,#7a292d8c,#3a2019b3),url('${branch.cardImage}')` } : undefined}><MapPin /><span>{branch.tag}</span></div>
            <div className="location-info">
              <span>{capacityLabel(branch)}</span>
              <h3>{branch.name}</h3>
              <p>{branch.address}</p>
              <a className="branch-phone" href={telLink(branch.phone)} aria-label={`Call ${branch.name}`}><Phone size={15} /> {branch.phone}</a>
              <div className="location-actions">
                <a href={directionsLink(branch)} target="_blank" rel="noreferrer">Directions <ExternalLink /></a>
                <a href={reviewsLink(branch)} target="_blank" rel="noreferrer">Google Reviews</a>
                <Link to={`/locations/${branch.slug}`}>View Branch <ArrowRight /></Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function BranchReviews({ branch }) {
  return (
    <section className="branch-reviews section-pad">
      <div className="rating">
        <span>Google Reviews</span>
        <strong>{branch.rating}</strong>
        <RatingStars rating={branch.rating} size={20} />
        <p>{branch.reviews ? `${branch.reviews} reviews on Google` : `Google rating for ${branch.name}`}, checked {ratingsCheckedOn}</p>
      </div>
      <div className="branch-review-copy">
        <SectionTitle eyebrow="Real Guest Feedback" title={`See original reviews for ${branch.name}.`} text="Open the live Google listing to check ratings, directions, photos and recent customer experiences." />
        <div className="review-actions">
          <a className="btn solid" href={reviewsLink(branch)} target="_blank" rel="noreferrer">Open Google Reviews <ExternalLink size={17} /></a>
          <a className="btn outline" href={directionsLink(branch)} target="_blank" rel="noreferrer">Get Directions <ArrowRight size={17} /></a>
        </div>
      </div>
    </section>
  )
}

function Gallery() {
  return (
    <section className="gallery section-pad">
      <SectionTitle eyebrow="The Village Gallery" title="A glimpse of good times." />
      <div className="gallery-grid">
        {[
          ['g-food', '/images/kv/village-feast.webp', 'Food Photography', 'Kathiyawadi Village signature paneer sabji with naan'],
          ['g-family', '/images/kv/celebration-moment.webp', 'Customer Moments', 'Customer moment at Kathiyawadi Village'],
          ['g-space', '/images/kv/interior.webp', 'Restaurant Interiors', 'Kathiyawadi Village dining hall interior'],
          ['g-event', '/images/v2/guests-events.webp', 'Events', 'Birthday celebration at Kathiyawadi Village'],
        ].map(([className, src, label, alt]) => (
          <div className={className} key={label}>
            <img src={src} alt={alt} width="1200" height={src.includes('celebration') ? '1200' : '1500'} loading="lazy" />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

// `image` optionally replaces the shared banner photo for one page (e.g. a branch).
function PageHero({ eyebrow, title, text, image, position = 'center 55%', children }) {
  const style = image
    ? { backgroundImage: `linear-gradient(90deg,#2a130ff2 0%,#341b15d9 45%,#5e242399 100%),url('${image}')`, backgroundPosition: position }
    : undefined
  return <section className="page-hero" style={style}><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{text}</p>{children}</section>
}

function About() {
  usePageMeta({ title: "Our Story | Kathiyawadi Village", description: "How Kathiyawadi Village grew from one family restaurant in 2014 into 7 pure-veg branches across Gujarat and the USA, run by Khodal Foods & Hospitality." })
  return (
    <main>
      <PageHero eyebrow="Our Story" title="A village idea with a world-sized vision." text="The journey of Khodal Foods & Hospitality is a story of honest flavour, determined people, and an enduring belief in heartfelt service." image="/images/v2/banner-about.webp" />
      <section className="about-intro section-pad">
        <div>
          <SectionTitle eyebrow="The Beginning" title="Built on food that brings people together." />
          <p>Founded with a simple ambition to serve authentic Kathiyawadi food in a welcoming family setting, Kathiyawadi Village grew one table, one guest, and one city at a time.</p>
          <p>Today, Kathiyawadi Village welcomes families across seven locations while staying true to the authentic flavours and generous hospitality that started our journey.</p>
        </div>
        <div className="heritage-mark">Gujarat To<br /><em>The World</em><span>From Gujarat to the world</span></div>
      </section>
      <section className="timeline section-pad photo-bg" style={{ '--bg': "url('/images/v2/about-timeline.webp')" }}>
        <SectionTitle light eyebrow="Our Journey" title="Growth with gratitude." />
        <div>
          {[
            ['2014', 'The first table', 'Our authentic hospitality journey begins.'],
            ['2018', 'A family favourite', 'New locations welcome thousands of new guests.'],
            ['2023', 'Growing destinations', 'Kathiyawadi Village grows while preserving its authentic heart.'],
            ['Today', 'Seven locations', 'Across Vadodara, Bharuch, Dwarka and New Jersey (USA).'],
          ].map(item => <article key={item[0]}><b>{item[0]}</b><h3>{item[1]}</h3><p>{item[2]}</p></article>)}
        </div>
      </section>
      <section className="values section-pad">
        <SectionTitle eyebrow="Vision & Mission" title="Hospitality without borders." />
        <div className="value-grid">
          <div><Globe2 /><h3>Our Vision</h3><p>To become the world's most loved ambassador of authentic Kathiyawadi hospitality.</p></div>
          <div><Heart /><h3>Our Mission</h3><p>To give every guest generous food, thoughtful service, and a reason to return.</p></div>
          <div><Award /><h3>Our Standard</h3><p>Pure vegetarian kitchens, consistent recipes, and excellence at every table.</p></div>
        </div>
      </section>
      <section className="world section-pad">
        <SectionTitle light eyebrow="The Next Chapter" title="International Goals" text="Dubai, Malaysia, Singapore, Thailand and more great cities of India are part of our planned next chapter." />
        <Link className="btn gold" to="/franchise">Grow With Us <ArrowRight /></Link>
      </section>
    </main>
  )
}

function Locations() {
  usePageMeta({ title: "All Branches | Kathiyawadi Village Vadodara, Bharuch, Dwarka & USA", description: "Find your nearest Kathiyawadi Village: Sama, Bhayli, Manjalpur and Waghodia in Vadodara, plus Bharuch, Dwarka and New Jersey. Addresses, phone numbers and directions." })
  return (
    <main>
      <PageHero eyebrow="Find Your Village" title="Seven locations. One warm welcome." text="Discover authentic Kathiyawadi food, generous spaces and memorable family dining near you." image="/images/v2/banner-locations.webp" />
      <LocationsPreview />
    </main>
  )
}

// Photos for the "Inside the restaurant" section on every location page.
// Each branch has its own folder: public/images/branches/<slug>/<file>.webp
// To change a photo, replace the file with the same name (see BRANCH-PHOTOS.md).
const branchPhotoSlots = [
  { file: 'reception', label: 'Reception', text: 'A warm welcome the moment you walk in.' },
  { file: 'dining-hall', label: 'Main Dining Hall', text: 'Spacious, bright and made for families.' },
  { file: 'family-booths', label: 'Family Booths', text: 'Comfortable booth seating for relaxed meals.' },
  { file: 'seating', label: 'Tables & Chairs', text: 'Flexible tables for couples, families and groups.' },
  { file: 'group-dining', label: 'Group & Party Dining', text: 'Room to celebrate birthdays and get-togethers.' },
  { file: 'kitchen', label: 'Our Kitchen', text: 'Fresh food prepared with care, every service.' },
]

function BranchInterior({ branch }) {
  const [open, setOpen] = useState(null)
  const custom = Boolean(branch.interiorPhotos?.length)
  const photos = (branch.interiorPhotos || branchPhotoSlots).map(slot => ({ ...slot, src: `/images/branches/${branch.slug}/${slot.file}.webp` }))

  useEffect(() => {
    if (open === null) return undefined
    const onKey = e => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') setOpen(index => (index + 1) % photos.length)
      if (e.key === 'ArrowLeft') setOpen(index => (index - 1 + photos.length) % photos.length)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, photos.length])

  return (
    <section className="branch-interior section-pad">
      <div className="section-head-row">
        <SectionTitle
          eyebrow="Inside the restaurant"
          title={`Take a look inside ${branch.name}.`}
          text={`${custom ? 'See the dining hall and seating before you visit.' : 'See the reception, dining hall and seating before you visit.'} ${branch.capacity.includes('+') ? `Seats ${branch.capacity} guests.` : ''}`}
        />
      </div>
      <div className={`interior-grid${custom ? ' custom' : ''}`}>
        {photos.map((photo, index) => (
          <button
            type="button"
            className={custom
              ? `interior-tile${photo.size ? ` ${photo.size}` : ''}${photo.mobileWide || (index === photos.length - 1 && photos.filter(item => item.size !== 'big').length % 2 === 1) ? ' mobile-wide' : ''}`
              : `interior-tile t${index + 1}`} key={photo.file} onClick={() => setOpen(index)} aria-label={`Open ${photo.label} photo`}>
            <img src={photo.src} alt={`${photo.label} at Kathiyawadi Village ${branch.name}`} loading="lazy" />
            <span className="interior-caption"><b>{photo.label}</b><small>{photo.text}</small></span>
          </button>
        ))}
      </div>
      {open !== null && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={photos[open].label} onClick={() => setOpen(null)}>
          <button type="button" className="lightbox-close" aria-label="Close" onClick={() => setOpen(null)}><X /></button>
          <button type="button" className="lightbox-nav prev" aria-label="Previous photo" onClick={e => { e.stopPropagation(); setOpen((open - 1 + photos.length) % photos.length) }}><ChevronLeft /></button>
          <figure onClick={e => e.stopPropagation()}>
            <img src={photos[open].src} alt={`${photos[open].label} at Kathiyawadi Village ${branch.name}`} />
            <figcaption><b>{photos[open].label}</b> {photos[open].text} <span>{open + 1} / {photos.length}</span></figcaption>
          </figure>
          <button type="button" className="lightbox-nav next" aria-label="Next photo" onClick={e => { e.stopPropagation(); setOpen((open + 1) % photos.length) }}><ChevronRight /></button>
        </div>
      )}
    </section>
  )
}

function Branch() {
  const slug = useLocation().pathname.replace(/\/+$/, '').split('/').pop()
  const branch = branches.find(item => item.slug === slug)
  if (!branch) return <NotFound />
  return <BranchPage branch={branch} />
}

function BranchPage({ branch }) {
  usePageMeta({
    title: `Kathiyawadi Village ${branch.name.replace(/ \(.*\)$/, '')}, ${branch.city} | Address, Phone & Booking`,
    description: `Kathiyawadi Village ${branch.name}: pure-veg Kathiyawadi, Gujarati and Punjabi family restaurant at ${branch.address}. Call ${branch.phone}, see photos, Google rating ${branch.rating} and book a table.`,
  })
  return (
    <main>
      <PageHero eyebrow={`${branch.tag} - ${capacityLabel(branch)}`} title={`Kathiyawadi Village ${branch.name}`} text={`Perfect for family dining, birthday parties and group celebrations in ${branch.name}.`} image={branch.heroImage} position={branch.heroPosition} />
      <section className="branch-grid section-pad">
        <div className="branch-details">
          <h2>Plan your visit</h2>
          <div><MapPin /><span><b>Address</b>{branch.address}</span></div>
          <div><Phone /><span><b>Contact</b><a href={telLink(branch.phone)}>{branch.phone}</a></span></div>
          <div><CalendarDays /><span><b>Hours</b>{branch.hours || hours}</span></div>
          {branch.website && <div><Globe2 /><span><b>Website</b><a href={branch.website} target="_blank" rel="noreferrer">{branch.website.replace(/^https?:\/\/(www\.)?/, '')}</a></span></div>}
          <p className="branch-note">{weekendNote}</p>
          <div className="branch-buttons">
            <a className="btn solid" href={telLink(branch.phone)}><Phone /> Call Branch</a>
            <button className="btn outline" type="button" onClick={() => whatsapp(`Hello Kathiyawadi Village ${branch.name}, I would like to enquire.`, branch.wa)}><FaWhatsapp /> WhatsApp Branch</button>
            <a className="btn solid" href={directionsLink(branch)} target="_blank" rel="noreferrer">Get Directions <ArrowRight /></a>
            <a className="btn outline" href={reviewsLink(branch)} target="_blank" rel="noreferrer">Google Reviews <ExternalLink /></a>
          </div>
        </div>
        <div className="branch-feature">
          <img src={branch.dishImage || '/images/kv/rice-thali.webp'} alt={`Popular dish at Kathiyawadi Village ${branch.name}`} width="1000" height="1000" loading="lazy" />
          <span>Popular at {branch.name}</span>
          <h3>Village Feast & Chef Specials</h3>
        </div>
      </section>
      <BranchInterior branch={branch} key={branch.slug} />
      <section className="booking-section">
        <div className="booking-intro">
          <span className="eyebrow">Reserve at {branch.name}</span>
          <h2>Your table is waiting.</h2>
          <p>Send a booking request and our team will confirm it on WhatsApp.</p>
        </div>
        <BookingForm initialLocation={branch.name} />
      </section>
      <BranchReviews branch={branch} />
      <Gallery />
    </main>
  )
}

function SmartMenu() {
  usePageMeta({ title: "Menu | Kathiyawadi Village", description: "Full Kathiyawadi Village menu: Kathiyawadi shaak, rotla, Rajasthani dal baati, Punjabi paneer, Chinese, biryani, thali and sweets. 100% pure vegetarian." })
  const cats = ['All', ...menuSections.map(section => section.category)]
  const [active, setActive] = useState('All')
  const shown = active === 'All' ? menuSections : menuSections.filter(section => section.category === active)
  return (
    <main>
      <PageHero eyebrow="Pure Veg - Multi Cuisine" title="A menu made for every mood." text="Every visible item from our Sama menu, thoughtfully organized and shown without prices." image="/images/v2/banner-menu.webp" />
      <section className="menu-page section-pad">
        <div className="filters">{cats.map(cat => <button className={active === cat ? 'active' : ''} type="button" onClick={() => setActive(cat)} key={cat}>{cat}</button>)}</div>
        <div className="menu-sections">
          {shown.map(section => (
            <article className="menu-section-card" key={section.category}>
              {menuImages[section.category] && (
                <div className="menu-section-photo">
                  <img src={`/images/v2/${menuImages[section.category]}.webp`} alt={`${section.category} at Kathiyawadi Village`} loading="lazy" />
                </div>
              )}
              <div className="menu-section-head">
                <span>{section.category}</span>
                <Star size={18} />
              </div>
              <div className="menu-section-list">
                {section.items.map(item => {
                  const normalized = typeof item === 'string' ? { name: item } : item
                  return (
                    <div className="menu-line" key={normalized.name}>
                      <h3>{normalized.name}</h3>
                      {normalized.detail && <p>{normalized.detail}</p>}
                    </div>
                  )
                })}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

function Party() {
  usePageMeta({ title: "Birthday Parties, Events & Catering | Kathiyawadi Village", description: "Celebrate birthdays, anniversaries, kitty parties, corporate events and family functions at Kathiyawadi Village, or book outdoor and wedding catering." })
  return (
    <main>
      <PageHero eyebrow="Celebrations & Catering" title="You celebrate. We handle the hospitality." text="From intimate birthdays to wedding catering, our team brings generous food and thoughtful service to every occasion." image="/images/v2/banner-celebrations.webp" />
      <section className="services section-pad">
        {[
          ['Birthday Parties', 'svc-birthday'],
          ['Anniversary Parties', 'svc-anniversary'],
          ['Corporate Events', 'svc-corporate'],
          ['Kitty Parties', 'svc-kitty'],
          ['Family Functions', 'svc-family'],
          ['Outdoor Catering', 'svc-outdoor-catering'],
          ['Wedding Catering', 'svc-wedding-catering'],
        ].map(([service, photo], index) => (
          <div key={service} className="service-card" style={{ backgroundImage: `linear-gradient(180deg,#2d171340 0%,#2d1713e6 100%),url('/images/v2/${photo}.webp')` }}>
            <span>0{index + 1}</span>
            <h3>{service}</h3>
          </div>
        ))}
      </section>
      <section className="celebration-strip section-pad">
        <SectionTitle eyebrow="Moments at the Village" title="Where every celebration feels like family." />
        <div className="celebration-photos">
          {[
            ['/images/kv/friends-sharing.webp', 'Friends sharing food at Kathiyawadi Village', 'Shared plates'],
            ['/images/kv/young-guest.webp', 'Young guest enjoying a meal at Kathiyawadi Village', 'Happy guests'],
            ['/images/kv/rotla-chutney.webp', 'Rotla being dipped in green chutney', 'Village flavours'],
            ['/images/kv/soup-pour.webp', 'Hot soup being poured into a bowl', 'Served fresh'],
          ].map(([src, alt, label]) => (
            <figure key={src}>
              <img src={src} alt={alt} loading="lazy" />
              <figcaption>{label}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className="booking-section">
        <div className="booking-intro"><span className="eyebrow">Plan Your Event</span><h2>Tell us what you are celebrating.</h2><p>Share your requirements and our events team will connect with you on WhatsApp.</p></div>
        <BookingForm event />
      </section>
    </main>
  )
}

function LeadForm({ type }) {
  const [sent, lockSend] = useSendLock()
  const [form, setForm] = useState({ name: '', mobile: '', city: '', budget: '', message: '' })
  const change = e => setForm({ ...form, [e.target.name]: e.target.value })
  const submit = e => {
    e.preventDefault()
    if (sent) return
    lockSend()
    const lead = {
      id: `KV-${Date.now()}`,
      type,
      createdAt: new Date().toISOString(),
      name: form.name,
      mobile: form.mobile,
      location: form.city,
      eventType: '',
      guests: '',
      date: '',
      time: '',
      request: form.message || 'None',
      budget: form.budget,
      status: 'new',
    }
    persistLead(lead)
    whatsapp(`New ${type} Enquiry\n\nLead ID: ${lead.id}\nName: ${form.name}\nMobile: ${form.mobile}\nCity: ${form.city}\n${form.budget ? `Budget: ${form.budget}\n` : ''}Message: ${form.message}`, type === 'Franchise' ? franchiseWA : WA, { lead: true })
  }

  return (
    <form className="lead-form" onSubmit={submit}>
      {['name', 'mobile', 'city'].map(field => <label key={field}><span>{field[0].toUpperCase() + field.slice(1)}</span><input required name={field} value={form[field]} onChange={change} /></label>)}
      {type === 'Franchise' && (
        <label>
          <span>Investment Budget</span>
          <select required name="budget" value={form.budget} onChange={change}>
            <option value="">Select a range</option>
            <option>Rs 50L - Rs 1Cr</option>
            <option>Rs 1Cr - Rs 2Cr</option>
            <option>Rs 2Cr+</option>
          </select>
        </label>
      )}
      <label className="wide"><span>Message</span><textarea name="message" value={form.message} onChange={change} /></label>
      <button className="btn solid wide" type="submit" disabled={sent}>{sent ? 'Sent ✓ - please complete it on WhatsApp' : <>Send Enquiry on WhatsApp <ArrowRight /></>}</button>
    </form>
  )
}

function Franchise() {
  usePageMeta({ title: "Franchise Opportunity | Kathiyawadi Village", description: "Open a Kathiyawadi Village franchise in your city. Proven pure-veg restaurant model with recipes, training, operations and marketing support." })
  return (
    <main>
      <PageHero eyebrow="Franchise Opportunity" title="Bring the Village to your city." text="Build a future-ready restaurant business with a loved Gujarati hospitality brand and an experienced operating team." image="/images/v2/banner-franchise.webp">
        <a className="btn gold hero-apply" href="#franchise-form">Apply for a Franchise <ArrowRight size={17} /></a>
      </PageHero>
      <section className="franchise-metrics">
        <div><b>7</b><span>Locations in India &amp; USA</span></div>
        <div><b>{customerCount}</b><span>{customerServedLabel}</span></div>
        <div><b>1</b><span>Proven restaurant model</span></div>
        <div><b>Global</b><span>Expansion ambition</span></div>
      </section>
      <section className="support section-pad">
        <SectionTitle eyebrow="A Partnership Built To Perform" title="More than a franchise. A complete support system." />
        <div className="feature-grid">{['Site Selection', 'Restaurant Design', 'Kitchen & Operations', 'Training & Recruitment', 'Launch Marketing', 'Ongoing Growth'].map((item, index) => <div className="feature-card" key={item}><b>0{index + 1}</b><h3>{item}</h3><p>Hands-on guidance from an experienced hospitality team.</p></div>)}</div>
      </section>
      <section id="franchise-form" className="lead-section section-pad photo-bg" style={{ '--bg': "url('/images/v2/franchise-lead.webp')" }}>
        <SectionTitle light eyebrow="Start A Conversation" title="Become a franchise partner." text="Tell us about your city and investment plan. Our expansion team will connect with you personally." />
        <div className="franchise-contact">
          <a href={`tel:${franchisePhone.replace(/\s/g, '')}`}><Phone /> {franchisePhone}</a>
          <a href={`mailto:${franchiseEmail}`}><Mail /> {franchiseEmail}</a>
          <button type="button" onClick={() => whatsapp('Hello Kathiyawadi Village, I would like to enquire about franchise opportunities.', franchiseWA)}>
            <FaWhatsapp /> WhatsApp Franchise Team
          </button>
        </div>
        <LeadForm type="Franchise" />
      </section>
    </main>
  )
}

function Careers() {
  usePageMeta({ title: "Careers | Kathiyawadi Village", description: "Jobs at Kathiyawadi Village: restaurant staff, kitchen team, managers and corporate roles. Apply on WhatsApp." })
  return (
    <main>
      <PageHero eyebrow="Careers" title="Build memorable hospitality with us." text="Join a team where warm service, honest effort and growth are always on the menu." image="/images/v2/banner-careers.webp" />
      <section className="jobs section-pad">
        {[
          ['Restaurant Staff', 'Service associates, hosts and cashiers', '919875128230', '+91 98751 28230'],
          ['Kitchen Team', 'Chefs, cooks and kitchen stewards', '919875128230', '+91 98751 28230'],
          ['Management Team', 'Restaurant and area managers', '919875128230', '+91 98751 28230'],
          ['Corporate Team', 'Marketing, HR, finance and expansion', '919925055330', '+91 99250 55330'],
        ].map(([title, text, number, label]) => (
          <article key={title}>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
              <a className="job-phone" href={`tel:+${number}`}><Phone size={15} /> {label}</a>
            </div>
            <button className="btn outline" type="button" onClick={() => whatsapp(`Hello, I would like to apply for the ${title} at Kathiyawadi Village.`, number)}>Apply via WhatsApp <ArrowRight /></button>
          </article>
        ))}
      </section>
    </main>
  )
}

function Contact() {
  usePageMeta({ title: "Contact Us | Kathiyawadi Village", description: "Call or WhatsApp Kathiyawadi Village. Phone numbers for every branch, email and directions." })
  return (
    <main>
      <PageHero eyebrow="Contact Us" title="We would love to hear from you." text="Bookings, feedback, catering or partnerships - there is always someone ready to help." image="/images/v2/storefront-night.webp" />
      <section className="contact-grid section-pad">
        <div><Phone /><h3>Call Us</h3><a href={`tel:${phone}`}>{phone}</a></div>
        <div><FaWhatsapp /><h3>WhatsApp</h3><button type="button" onClick={() => whatsapp('Hello Kathiyawadi Village, I would like to get in touch.')}>Start a conversation</button></div>
        <div><MapPin /><h3>Visit Us</h3><Link to="/locations">Explore all locations</Link></div>
        <div><Globe2 /><h3>Email</h3><a href={`mailto:${email}`}>{email}</a></div>
      </section>
      <section className="branch-contacts section-pad">
        <SectionTitle eyebrow="Call Your Branch" title="Speak to the restaurant directly." />
        <div className="branch-contact-list">
          {branches.map(branch => (
            <div key={branch.slug}>
              <Link to={`/locations/${branch.slug}`}>{branch.name}</Link>
              <a className="branch-phone" href={telLink(branch.phone)} aria-label={`Call ${branch.name}`}><Phone size={15} /> {branch.phone}</a>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}

function LegalPage({ page }) {
  usePageMeta({ title: `${page.title} | Kathiyawadi Village`, description: page.intro })
  return (
    <main>
      <PageHero eyebrow={page.eyebrow} title={page.title} text={`Effective Date: ${page.effectiveDate}`} />
      <section className="legal-page section-pad">
        <div className="legal-intro">
          <p>{page.intro}</p>
        </div>
        <div className="legal-sections">
          {page.sections.map(section => (
            <article className="legal-card" key={section.heading}>
              <h2>{section.heading}</h2>
              <ul>
                {section.points.map(point => <li key={point}>{point}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

function NotFound() {
  usePageMeta({ title: 'Page Not Found | Kathiyawadi Village', description: 'This page could not be found.', noindex: true })
  return (
    <main>
      <PageHero eyebrow="Page Not Found" title="This page is not on the menu." text="The link may be old or mistyped. These will take you to the right place." />
      <section className="sitemap-page section-pad">
        {[['Home', '/'], ['Our Locations', '/locations'], ['Menu', '/menu'], ['Contact Us', '/contact']].map(([label, href]) => (
          <Link className="sitemap-link" key={href} to={href}><span>{label}</span><ArrowRight /></Link>
        ))}
      </section>
    </main>
  )
}

function SitemapPage() {
  usePageMeta({ title: "Sitemap | Kathiyawadi Village", description: "Quick links to every page of the Kathiyawadi Village website." })
  const siteLinks = [
    ['Home', '/'],
    ['Our Story', '/about'],
    ['Locations', '/locations'],
    ['Menu', '/menu'],
    ['Celebrations', '/party-orders'],
    ['Franchise', '/franchise'],
    ['Careers', '/careers'],
    ['Contact Us', '/contact'],
    ['Privacy Policy', '/privacy-policy'],
    ['Terms & Conditions', '/terms-and-conditions'],
    ['Disclaimer', '/disclaimer'],
  ]

  return (
    <main>
      <PageHero eyebrow="Website Guide" title="Sitemap" text="Quick links to the key pages across the Kathiyawadi Village website." />
      <section className="sitemap-page section-pad">
        {siteLinks.map(([label, href]) => (
          <Link className="sitemap-link" key={href} to={href}>
            <span>{label}</span>
            <ArrowRight />
          </Link>
        ))}
      </section>
    </main>
  )
}

function LeadDashboard() {
  usePageMeta({ title: 'Owner Dashboard | Kathiyawadi Village', description: 'Private owner area.', noindex: true })
  const [session, setSession] = useState(getOwnerSession)
  const [credentials, setCredentials] = useState({
    email: email,
    password: '',
  })
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [needsSetup, setNeedsSetup] = useState(false)
  const [setupForm, setSetupForm] = useState({ code: '', confirm: '' })
  const importInputRef = useRef(null)

  useEffect(() => {
    if (session) return undefined
    let active = true
    ownerNeedsSetup()
      .then(value => { if (active) setNeedsSetup(value) })
      .catch(setupError => { if (active) setError(setupError.message) })
    return () => { active = false }
  }, [session])
  const [filters, setFilters] = useState({
    location: 'all',
    source: 'all',
    type: 'all',
    status: 'all',
    period: 'all',
    from: '',
    to: '',
    search: '',
  })

  useEffect(() => {
    if (!session) return undefined
    let active = true
    const load = async () => {
      setLoading(true)
      try {
        const data = await fetchOwnerLeads(session)
        if (active) setLeads(data)
      } catch (loadError) {
        if (!active) return
        if (loadError.status === 401) {
          ownerSignOut()
          setSession(null)
        }
        setError(loadError.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    window.addEventListener('kv-leads-updated', load)
    return () => {
      active = false
      window.removeEventListener('kv-leads-updated', load)
    }
  }, [session])

  const refresh = async () => {
    setLoading(true)
    setError('')
    try {
      setLeads(await fetchOwnerLeads(session))
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }

  const login = async e => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      setSession(await ownerSignIn(credentials.email, credentials.password))
      setCredentials(current => ({ ...current, password: '' }))
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setLoading(false)
    }
  }

  const importCsv = async event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    setNotice('')
    setLoading(true)
    try {
      const imported = parseLeadsCsv(await file.text())
      const result = await importOwnerLeads(session, imported)
      setNotice(`Imported ${result.added} lead(s). ${result.skipped} skipped (already saved or incomplete).`)
      setLeads(await fetchOwnerLeads(session))
    } catch (importError) {
      setError(importError.message)
    } finally {
      setLoading(false)
    }
  }

  const createOwner = async e => {
    e.preventDefault()
    setError('')
    if (credentials.password !== setupForm.confirm) {
      setError('The two passwords do not match.')
      return
    }
    setLoading(true)
    try {
      setSession(await ownerSetup(setupForm.code, credentials.email, credentials.password))
      setCredentials(current => ({ ...current, password: '' }))
      setSetupForm({ code: '', confirm: '' })
      setNeedsSetup(false)
    } catch (setupError) {
      setError(setupError.message)
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    ownerSignOut()
    setSession(null)
    setLeads([])
  }

  const filteredLeads = useMemo(() => {
    const now = new Date()
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startTomorrow = new Date(startToday)
    startTomorrow.setDate(startTomorrow.getDate() + 1)
    const startYesterday = new Date(startToday)
    startYesterday.setDate(startYesterday.getDate() - 1)
    const startWeek = new Date(startToday)
    startWeek.setDate(startWeek.getDate() - startWeek.getDay())
    const startMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startYear = new Date(now.getFullYear(), 0, 1)
    const query = filters.search.trim().toLowerCase()

    return leads.filter(lead => {
      const created = new Date(lead.createdAt)
      const matchesLocation = filters.location === 'all' || lead.location === filters.location
      const matchesType = filters.type === 'all' || lead.type === filters.type
      const matchesSource = filters.source === 'all' || (lead.source || 'Not recorded') === filters.source
      const matchesStatus = filters.status === 'all' || (lead.status || 'new') === filters.status
      const matchesSearch = !query || [lead.id, lead.name, lead.mobile, lead.location, lead.request, lead.source, lead.attribution?.utm_campaign]
        .some(value => String(value || '').toLowerCase().includes(query))

      let matchesPeriod = true
      if (filters.period === 'today') matchesPeriod = created >= startToday && created < startTomorrow
      if (filters.period === 'yesterday') matchesPeriod = created >= startYesterday && created < startToday
      if (filters.period === 'week') matchesPeriod = created >= startWeek && created < startTomorrow
      if (filters.period === 'month') matchesPeriod = created >= startMonth && created < startTomorrow
      if (filters.period === 'year') matchesPeriod = created >= startYear && created < startTomorrow
      if (filters.period === 'custom') {
        const from = filters.from ? new Date(`${filters.from}T00:00:00`) : null
        const to = filters.to ? new Date(`${filters.to}T23:59:59`) : null
        matchesPeriod = (!from || created >= from) && (!to || created <= to)
      }

      return matchesLocation && matchesSource && matchesType && matchesStatus && matchesSearch && matchesPeriod
    })
  }, [filters, leads])

  const csv = useMemo(() => {
    const headers = ['ID', 'Type', 'Status', 'Created At', 'Name', 'Mobile', 'Location/City', 'Event Type', 'Guests', 'Booking Date', 'Booking Time', 'Budget', 'Request', 'Source', 'Campaign', 'Ad', 'Placement', 'Landing Page']
    const rows = filteredLeads.map(lead => {
      const a = lead.attribution || {}
      return [lead.id, lead.type, lead.status || 'new', lead.createdAt, lead.name, lead.mobile, lead.location, lead.eventType, lead.guests, lead.date, lead.time, lead.budget || '', lead.request, lead.source || '', a.utm_campaign || '', a.utm_content || '', a.utm_term || '', a.landing || '']
    })
    return [headers, ...rows].map(row => row.map(value => `"${String(value || '').replaceAll('"', '""')}"`).join(',')).join('\n')
  }, [filteredLeads])

  const downloadCsv = () => {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `kathiyawadi-village-leads-${todayValue()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const updateStatus = async (id, status) => {
    setError('')
    try {
      await updateOwnerLeadStatus(session, id, status)
      setLeads(current => current.map(lead => lead.id === id ? { ...lead, status } : lead))
    } catch (statusError) {
      setError(statusError.message)
    }
  }

  if (!session && needsSetup) {
    return (
      <main>
        <PageHero eyebrow="Private Owner Access" title="Create your owner account." text="One-time setup. After this, only this email and password can open the lead dashboard." />
        <section className="admin-login section-pad">
          <form className="admin-login-card" onSubmit={createOwner}>
            <LogIn />
            <h2>Owner Setup</h2>
            <label><span>Setup Code</span><input required autoComplete="off" value={setupForm.code} onChange={e => setSetupForm({ ...setupForm, code: e.target.value })} placeholder="KV-XXXXXX-XXXXXX-XXXXXX-XXXXXX" /></label>
            <label><span>Email</span><input required type="email" value={credentials.email} onChange={e => setCredentials({ ...credentials, email: e.target.value })} /></label>
            <label><span>Choose a Password</span><input required minLength={10} type="password" autoComplete="new-password" value={credentials.password} onChange={e => setCredentials({ ...credentials, password: e.target.value })} /></label>
            <label><span>Repeat Password</span><input required minLength={10} type="password" autoComplete="new-password" value={setupForm.confirm} onChange={e => setSetupForm({ ...setupForm, confirm: e.target.value })} /></label>
            {error && <p className="booking-error" role="alert">{error}</p>}
            <button className="btn solid" type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create Owner Account'}</button>
          </form>
        </section>
      </main>
    )
  }

  if (!session) {
    return (
      <main>
        <PageHero eyebrow="Private Owner Access" title="Sign in to your lead dashboard." text="Bookings and enquiries are available only to authorized Kathiyawadi Village owners." />
        <section className="admin-login section-pad">
          <form className="admin-login-card" onSubmit={login}>
            <LogIn />
            <h2>Owner Login</h2>
            <label><span>Email</span><input required type="email" value={credentials.email} onChange={e => setCredentials({ ...credentials, email: e.target.value })} /></label>
            <label><span>Password</span><input required type="password" value={credentials.password} onChange={e => setCredentials({ ...credentials, password: e.target.value })} /></label>
            {error && <p className="booking-error" role="alert">{error}</p>}
            <button className="btn solid" type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign In Securely'}</button>
          </form>
        </section>
      </main>
    )
  }

  return (
    <main>
      <PageHero eyebrow="Owner CMS" title="Booking and enquiry leads." text="Filter, review and manage every lead captured across Kathiyawadi Village locations." />
      <section className="lead-dashboard section-pad">
        <div className="admin-toolbar">
          <span>Signed in as <b>{session.email}</b></span>
          <button className="btn outline" type="button" onClick={logout}><LogOut size={16} /> Sign Out</button>
        </div>
        <div className="lead-summary">
          <div><b>{leads.length}</b><span>Total leads saved</span></div>
          <div><b>{filteredLeads.length}</b><span>Matching filters</span></div>
          <button className="btn solid" type="button" onClick={downloadCsv} disabled={!filteredLeads.length}><Download size={17} /> Download CSV</button>
          <button className="btn outline" type="button" onClick={refresh} disabled={loading}><RefreshCw size={17} /> {loading ? 'Loading...' : 'Refresh'}</button>
          <button className="btn outline" type="button" onClick={() => importInputRef.current?.click()} disabled={loading}><Upload size={17} /> Import CSV</button>
          <input ref={importInputRef} type="file" accept=".csv,text/csv" hidden onChange={importCsv} />
        </div>
        {notice && <p className="dashboard-note" role="status">{notice}</p>}
        <div className="lead-filters">
          <label><span>Location</span><select value={filters.location} onChange={e => setFilters({ ...filters, location: e.target.value })}><option value="all">All locations</option>{[...new Set(leads.map(lead => lead.location).filter(Boolean))].sort().map(location => <option key={location}>{location}</option>)}</select></label>
          <label><span>Came from</span><select value={filters.source} onChange={e => setFilters({ ...filters, source: e.target.value })}><option value="all">All sources</option>{[...new Set(leads.map(lead => lead.source || 'Not recorded'))].sort().map(source => <option key={source}>{source}</option>)}</select></label>
          <label><span>Enquiry Type</span><select value={filters.type} onChange={e => setFilters({ ...filters, type: e.target.value })}><option value="all">All types</option>{[...new Set(leads.map(lead => lead.type).filter(Boolean))].sort().map(type => <option key={type}>{type}</option>)}</select></label>
          <label><span>Status</span><select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}><option value="all">All statuses</option><option value="new">New</option><option value="contacted">Contacted</option><option value="confirmed">Confirmed</option><option value="closed">Closed</option></select></label>
          <label><span>Received</span><select value={filters.period} onChange={e => setFilters({ ...filters, period: e.target.value })}><option value="all">All time</option><option value="today">Today</option><option value="yesterday">Yesterday</option><option value="week">This week</option><option value="month">This month</option><option value="year">This year</option><option value="custom">Custom dates</option></select></label>
          {filters.period === 'custom' && <label><span>From</span><input type="date" value={filters.from} onChange={e => setFilters({ ...filters, from: e.target.value })} /></label>}
          {filters.period === 'custom' && <label><span>To</span><input type="date" value={filters.to} onChange={e => setFilters({ ...filters, to: e.target.value })} /></label>}
          <label className="filter-search"><span>Search</span><div><Search size={15} /><input value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} placeholder="Name, mobile or lead ID" /></div></label>
        </div>
        {error && <p className="booking-error" role="alert">{error}</p>}
        <div className="lead-table-wrap">
          <table>
            <thead><tr><th>Received</th><th>Type</th><th>Status</th><th>Name</th><th>Mobile</th><th>Location</th><th>Guests</th><th>Booking</th><th>Request</th><th>Came from</th></tr></thead>
            <tbody>
              {filteredLeads.length ? filteredLeads.map(lead => (
                <tr key={lead.id}>
                  <td>{new Date(lead.createdAt).toLocaleString()}</td>
                  <td>{lead.type}</td>
                  <td><select className={`status-select status-${lead.status || 'new'}`} value={lead.status || 'new'} onChange={e => updateStatus(lead.id, e.target.value)}><option value="new">New</option><option value="contacted">Contacted</option><option value="confirmed">Confirmed</option><option value="closed">Closed</option></select></td>
                  <td>{lead.name}</td>
                  <td><a href={`tel:${lead.mobile}`}>{lead.mobile}</a></td>
                  <td>{lead.location}</td>
                  <td>{lead.guests || '-'}</td>
                  <td>{lead.date || '-'}{lead.time ? <><br />{displayTime(String(lead.time).slice(0, 5))}</> : ''}</td>
                  <td>{lead.budget ? <><b>Budget: {lead.budget}</b><br /></> : ''}{lead.request}</td>
                  <td>{lead.source || 'Not recorded'}{lead.attribution?.utm_campaign ? <><br /><small>{lead.attribution.utm_campaign}{lead.attribution.utm_content ? ` · ${lead.attribution.utm_content}` : ''}</small></> : ''}</td>
                </tr>
              )) : <tr><td colSpan="10">No leads match the selected filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <VisitStats session={session} />
        <TrackingSettings session={session} />
      </section>
    </main>
  )
}

const STAT_COLUMNS = [
  ['visitors', 'Visitors'],
  ['franchise', 'Franchise page views'],
  ['call_click', 'Call clicks'],
  ['whatsapp_click', 'WhatsApp clicks'],
  ['email_click', 'Email clicks'],
  ['directions_click', 'Directions clicks'],
  ['lead', 'Leads (forms)'],
]

function VisitStats({ session }) {
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setError('')
    fetchOwnerStats(session, days)
      .then(result => { if (active) setData(result) })
      .catch(statsError => { if (active) setError(statsError.message) })
    return () => { active = false }
  }, [session, days])

  const table = useMemo(() => {
    const bySource = {}
    for (const row of data?.rows || []) {
      const source = row.source || 'Direct / unknown'
      const entry = bySource[source] || (bySource[source] = { source })
      if (row.name === 'page_view') {
        entry.visitors = Number(row.visitors) || 0
        entry.franchise = Number(row.franchise_views) || 0
      } else {
        entry[row.name] = Number(row.total) || 0
      }
    }
    const rows = Object.values(bySource).sort((a, b) => (b.visitors || 0) - (a.visitors || 0))
    const total = { source: 'Total' }
    STAT_COLUMNS.forEach(([key]) => { total[key] = rows.reduce((sum, row) => sum + (row[key] || 0), 0) })
    return { rows, total }
  }, [data])

  const campaigns = useMemo(() => {
    const byCampaign = {}
    for (const row of data?.campaigns || []) {
      const key = `${row.source} · ${row.campaign}`
      const entry = byCampaign[key] || (byCampaign[key] = { key })
      entry[row.name] = (entry[row.name] || 0) + Number(row.total || 0)
    }
    return Object.values(byCampaign).sort((a, b) => (b.lead || 0) - (a.lead || 0) || (b.page_view || 0) - (a.page_view || 0))
  }, [data])

  return (
    <div className="dashboard-panel">
      <div className="dashboard-panel-head">
        <h3>Website visits and clicks</h3>
        <label><span>Period</span><select value={days} onChange={e => setDays(Number(e.target.value))}><option value={1}>Last 24 hours</option><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option><option value={0}>All time</option></select></label>
      </div>
      <p className="dashboard-note">Where visitors came from, and what they clicked. Counting started on 31 December 2026.</p>
      {error && <p className="booking-error" role="alert">{error}</p>}
      <div className="lead-table-wrap">
        <table>
          <thead><tr><th>Came from</th>{STAT_COLUMNS.map(([key, label]) => <th key={key}>{label}</th>)}</tr></thead>
          <tbody>
            {table.rows.length ? [...table.rows, table.total].map(row => (
              <tr key={row.source} className={row.source === 'Total' ? 'stats-total' : ''}>
                <td>{row.source}</td>
                {STAT_COLUMNS.map(([key]) => <td key={key}>{row[key] || 0}</td>)}
              </tr>
            )) : <tr><td colSpan={STAT_COLUMNS.length + 1}>{data ? 'No visits recorded in this period yet.' : 'Loading...'}</td></tr>}
          </tbody>
        </table>
      </div>
      {campaigns.length > 0 && (
        <div className="lead-table-wrap">
          <table>
            <thead><tr><th>Ad campaign</th><th>Page views</th><th>Calls</th><th>WhatsApp</th><th>Leads</th></tr></thead>
            <tbody>{campaigns.map(row => <tr key={row.key}><td>{row.key}</td><td>{row.page_view || 0}</td><td>{row.call_click || 0}</td><td>{row.whatsapp_click || 0}</td><td>{row.lead || 0}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function TrackingSettings({ session }) {
  const [settings, setSettings] = useState(null)
  const [form, setForm] = useState({ pixelId: '', token: '', testCode: '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    fetchTrackingSettings(session)
      .then(result => {
        if (!active) return
        setSettings(result)
        setForm({ pixelId: result.pixelId || '', token: '', testCode: result.testCode || '' })
      })
      .catch(loadError => { if (active) setError(loadError.message) })
    return () => { active = false }
  }, [session])

  const save = async (e, extra = {}) => {
    e?.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const result = await saveTrackingSettings(session, { ...form, ...extra })
      setSettings(result)
      setForm({ pixelId: result.pixelId || '', token: '', testCode: result.testCode || '' })
      setMessage('Saved. The website starts using it within 5 minutes.')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="dashboard-panel tracking-settings" onSubmit={save}>
      <h3>Facebook / Instagram ad tracking</h3>
      <p className="dashboard-note">
        Pixel: <b>{settings?.pixelId ? 'On' : 'Off'}</b> · Server sending (Conversions API): <b>{settings?.hasToken ? 'On' : 'Off'}</b>
        {settings?.last && <> · Last lead sent to Meta: <b>{settings.last.ok ? 'OK' : `Error: ${settings.last.message}`}</b> ({new Date(settings.last.at).toLocaleString()})</>}
      </p>
      <label><span>Meta Pixel / Dataset ID</span><input inputMode="numeric" value={form.pixelId} onChange={e => setForm({ ...form, pixelId: e.target.value })} placeholder="e.g. 1234567890123456" /></label>
      <label><span>Conversions API access token {settings?.hasToken ? '(saved - leave empty to keep)' : ''}</span><input type="password" autoComplete="off" value={form.token} onChange={e => setForm({ ...form, token: e.target.value })} placeholder={settings?.hasToken ? '••••••••••••' : 'Paste the token from Events Manager'} /></label>
      <label><span>Test event code (only while testing)</span><input value={form.testCode} onChange={e => setForm({ ...form, testCode: e.target.value })} placeholder="e.g. TEST12345" /></label>
      {error && <p className="booking-error" role="alert">{error}</p>}
      {message && <p className="dashboard-note" role="status">{message}</p>}
      <div className="tracking-actions">
        <button className="btn solid" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save tracking settings'}</button>
        {settings?.hasToken && <button className="btn outline" type="button" disabled={saving} onClick={() => save(null, { clearToken: true })}>Remove token</button>}
      </div>
    </form>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Tracker />
      <ScrollTop />
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/locations" element={<Locations />} />
        <Route path="/locations/:slug" element={<Branch />} />
        <Route path="/menu" element={<SmartMenu />} />
        <Route path="/party-orders" element={<Party />} />
        <Route path="/franchise" element={<Franchise />} />
        <Route path="/investors" element={<Navigate to="/franchise" replace />} />
        <Route path="/careers" element={<Careers />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy-policy" element={<LegalPage page={legalPages.privacy} />} />
        <Route path="/terms-and-conditions" element={<LegalPage page={legalPages.terms} />} />
        <Route path="/disclaimer" element={<LegalPage page={legalPages.disclaimer} />} />
        <Route path="/sitemap" element={<SitemapPage />} />
        <Route path="/lead-dashboard" element={<LeadDashboard />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  )
}

export default App
