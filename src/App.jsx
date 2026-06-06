import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { supabase } from './lib/supabaseClient.js';
import { restaurants as fallbackRestaurants } from './data/restaurants.js';

const initialFilters = {
  city: '',
  area: '',
  cuisine: '',
  budget: '',
};

const DEFAULT_SEARCH_RADIUS = 7000;
const WIDE_SEARCH_RADIUS = 12000;

const translations = {
  en: {
    home: 'Home',
    search: 'Search',
    light: 'Light',
    dark: 'Dark',
    heroEyebrow: 'Riyadh restaurant picker',
    heroTitle: 'Pick dinner with less scrolling and more confidence.',
    heroText:
      'Choose an area, craving, and budget, then let YallaEat shortlist nearby food places and help you choose one.',
    startSearching: 'Start searching',
    premiumPick: 'Premium pick',
    quickBite: 'Quick bite',
    weekendMood: 'Weekend mood',
    searchTitle: 'Find a Riyadh spot for today.',
    reset: 'Reset',
    city: 'City',
    anyCity: 'Any city',
    area: 'Area',
    anyArea: 'Any area',
    cuisine: 'Cuisine',
    anyCuisine: 'Any cuisine',
    budget: 'Budget',
    anyBudget: 'Any budget',
    searching: 'Searching...',
    matches: 'matches',
    needDecision: 'Need a decision?',
    decisionText: 'Use your current filters, then let YallaEat choose one result.',
    pickForMe: 'Pick for me',
    useMyLocation: 'Use my location',
    locationSearching: 'Using your location...',
    locationPermissionDenied: 'Location permission denied. You can still search by city and area.',
    locationUnavailable: 'Location is not available right now. Try city and area search instead.',
    locationNotSupported: 'Your browser does not support location search.',
    locationActive: 'Searching near your current location.',
    mapNote: 'Map links open in Google Maps.',
    searchDataNote: 'Showing nearby food places. Some places may not include ratings or prices.',
    searchWiderArea: 'Search wider area',
    widerAreaActive: 'Searching a wider nearby area.',
    errorMessage: 'Search failed. Showing saved sample restaurants instead.',
    searchingRestaurants: 'Searching restaurants',
    findingMatches: 'Finding matches for your filters...',
    noRestaurants: 'No restaurants found',
    widerSearch: 'Try a wider area, cuisine, or budget.',
    rating: 'Rating',
    notRated: 'Not rated',
    unknown: 'Unknown',
    openGoogleMaps: 'Open in Google Maps',
    result: 'Result',
    noPickTitle: 'No restaurant picked yet',
    noPickText: 'Go to Search and use the Pick for me button to choose one.',
    backToSearch: 'Back to search',
    yourPick: 'Your pick',
    address: 'Address',
    shareWhatsApp: 'Share on WhatsApp',
    searchAgain: 'Search again',
    addToVote: 'Add to vote',
    selectedForVote: 'Selected',
    groupVote: 'Group vote',
    groupVoteText: 'Select restaurants, name the session, and share the voting link.',
    sessionTitle: 'Session title',
    sessionTitlePlaceholder: "Tonight's dinner",
    createGroupVote: 'Create group vote',
    selectedCount: 'selected',
    voteLinkReady: 'Voting link ready',
    openVoteLink: 'Open voting link',
    shareVoteWhatsApp: 'Share vote on WhatsApp',
    needRestaurants: 'Select at least two restaurants for a group vote.',
    creatingVote: 'Creating vote...',
    createVoteError: 'Could not create the voting session right now. Try again.',
    votePageTitle: 'Group vote',
    enterName: 'Your name',
    namePlaceholder: 'Sara',
    voteNow: 'Vote',
    alreadyVoted: 'This device already voted in this session.',
    duplicateVote: 'You already voted in this session from this device.',
    voteSaved: 'Vote saved.',
    voteError: 'Could not save your vote. Try again.',
    loadingVote: 'Loading voting session...',
    sessionMissing: 'Voting session not found.',
    viewResults: 'View results',
    resultsTitle: 'Vote results',
    winner: 'Winner',
    votes: 'votes',
    noVotesYet: 'No votes yet',
    footerAttribution: 'Restaurant data © OpenStreetMap contributors',
  },
  ar: {
    home: 'الرئيسية',
    search: 'البحث',
    light: 'فاتح',
    dark: 'داكن',
    heroEyebrow: 'اختيار مطاعم الرياض',
    heroTitle: 'اختر مطعمك بثقة وبدون بحث طويل.',
    heroText:
      'اختر المنطقة، نوع الأكل، والميزانية، ثم دع YallaEat يقترح لك أماكن قريبة مناسبة.',
    startSearching: 'ابدأ البحث',
    premiumPick: 'اختيار مميز',
    quickBite: 'وجبة سريعة',
    weekendMood: 'مزاج الويكند',
    searchTitle: 'ابحث عن مكان مناسب في الرياض.',
    reset: 'إعادة ضبط',
    city: 'المدينة',
    anyCity: 'أي مدينة',
    area: 'المنطقة',
    anyArea: 'أي منطقة',
    cuisine: 'نوع الأكل',
    anyCuisine: 'أي نوع',
    budget: 'الميزانية',
    anyBudget: 'أي ميزانية',
    searching: 'جاري البحث...',
    matches: 'نتائج',
    needDecision: 'تحتاج قرار؟',
    decisionText: 'استخدم اختياراتك الحالية، ثم دع YallaEat يختار نتيجة واحدة.',
    pickForMe: 'اختر لي',
    useMyLocation: 'استخدم موقعي',
    locationSearching: 'جاري استخدام موقعك...',
    locationPermissionDenied: 'تم رفض إذن الموقع. يمكنك البحث بالمدينة والمنطقة.',
    locationUnavailable: 'الموقع غير متاح الآن. جرّب البحث بالمدينة والمنطقة.',
    locationNotSupported: 'المتصفح لا يدعم البحث بالموقع.',
    locationActive: 'يتم البحث بالقرب من موقعك الحالي.',
    mapNote: 'روابط الخرائط تفتح في Google Maps.',
    searchDataNote: 'نعرض أماكن طعام قريبة. بعض الأماكن قد لا تحتوي على تقييمات أو أسعار.',
    searchWiderArea: 'ابحث في منطقة أوسع',
    widerAreaActive: 'يتم البحث في منطقة قريبة أوسع.',
    errorMessage: 'فشل البحث. يتم عرض أمثلة محفوظة بدلاً من ذلك.',
    searchingRestaurants: 'جاري البحث عن مطاعم',
    findingMatches: 'نبحث عن نتائج تناسب اختياراتك...',
    noRestaurants: 'لا توجد نتائج',
    widerSearch: 'جرّب منطقة أو نوع أكل أو ميزانية أوسع.',
    rating: 'التقييم',
    notRated: 'غير مقيّم',
    unknown: 'غير معروف',
    openGoogleMaps: 'افتح في Google Maps',
    result: 'النتيجة',
    noPickTitle: 'لم يتم اختيار مطعم بعد',
    noPickText: 'اذهب إلى البحث واستخدم زر اختر لي.',
    backToSearch: 'العودة للبحث',
    yourPick: 'اختيارك',
    address: 'العنوان',
    shareWhatsApp: 'مشاركة عبر واتساب',
    searchAgain: 'ابحث مرة أخرى',
    addToVote: 'أضف للتصويت',
    selectedForVote: 'تم الاختيار',
    groupVote: 'تصويت جماعي',
    groupVoteText: 'اختر مطاعم، سمّ الجلسة، ثم شارك رابط التصويت.',
    sessionTitle: 'عنوان الجلسة',
    sessionTitlePlaceholder: 'عشاء الليلة',
    createGroupVote: 'أنشئ تصويت جماعي',
    selectedCount: 'مختارة',
    voteLinkReady: 'رابط التصويت جاهز',
    openVoteLink: 'افتح رابط التصويت',
    shareVoteWhatsApp: 'مشاركة التصويت عبر واتساب',
    needRestaurants: 'اختر مطعمين على الأقل للتصويت الجماعي.',
    creatingVote: 'جاري إنشاء التصويت...',
    createVoteError: 'تعذر إنشاء التصويت الآن. حاول مرة أخرى.',
    votePageTitle: 'تصويت جماعي',
    enterName: 'اسمك',
    namePlaceholder: 'سارة',
    voteNow: 'صوّت',
    alreadyVoted: 'هذا الجهاز صوّت مسبقاً في هذه الجلسة.',
    duplicateVote: 'لقد صوّت مسبقاً في هذه الجلسة من هذا الجهاز.',
    voteSaved: 'تم حفظ التصويت.',
    voteError: 'تعذر حفظ التصويت. حاول مرة أخرى.',
    loadingVote: 'جاري تحميل جلسة التصويت...',
    sessionMissing: 'جلسة التصويت غير موجودة.',
    viewResults: 'عرض النتائج',
    resultsTitle: 'نتائج التصويت',
    winner: 'الفائز',
    votes: 'أصوات',
    noVotesYet: 'لا توجد أصوات بعد',
    footerAttribution: 'Restaurant data © OpenStreetMap contributors',
  },
};

function uniqueValues(key) {
  return [...new Set(fallbackRestaurants.map((restaurant) => restaurant[key]))].sort();
}

function App() {
  const [filters, setFilters] = useState(initialFilters);
  const [results, setResults] = useState(() => getFallbackResults(initialFilters));
  const [pickedRestaurant, setPickedRestaurant] = useState(null);
  const [selectedRestaurants, setSelectedRestaurants] = useState([]);
  const [sessionTitle, setSessionTitle] = useState('');
  const [shareLink, setShareLink] = useState('');
  const [isCreatingVote, setIsCreatingVote] = useState(false);
  const [voteSessionError, setVoteSessionError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [locationError, setLocationError] = useState('');
  const [userLocation, setUserLocation] = useState(null);
  const [searchRadius, setSearchRadius] = useState(DEFAULT_SEARCH_RADIUS);
  const [language, setLanguage] = useState(() => localStorage.getItem('language') || 'en');
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const navigate = useNavigate();

  const text = translations[language];
  const isArabic = language === 'ar';

  const cities = useMemo(() => uniqueValues('city'), []);
  const areas = useMemo(() => uniqueValues('area'), []);
  const cuisines = useMemo(() => uniqueValues('cuisine'), []);

  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRestaurants() {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const searchParams = new URLSearchParams(filters);
        searchParams.set('radius', String(searchRadius));

        if (userLocation) {
          searchParams.set('latitude', userLocation.latitude);
          searchParams.set('longitude', userLocation.longitude);
        }

        const response = await fetch(`/api/search-restaurants?${searchParams}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Restaurant search failed.');
        }

        const data = await response.json();
        setResults(data.restaurants);
      } catch (error) {
        if (error.name === 'AbortError') {
          return;
        }

        setErrorMessage(text.errorMessage);
        setResults(getFallbackResults(filters));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadRestaurants();

    return () => controller.abort();
  }, [filters, searchRadius, text.errorMessage, userLocation]);

  function updateFilter(event) {
    const { name, value } = event.target;
    setUserLocation(null);
    setLocationError('');
    setSearchRadius(DEFAULT_SEARCH_RADIUS);
    setFilters((current) => ({ ...current, [name]: value }));
    setPickedRestaurant(null);
  }

  function resetFilters() {
    setFilters(initialFilters);
    setPickedRestaurant(null);
    setUserLocation(null);
    setLocationError('');
    setSearchRadius(DEFAULT_SEARCH_RADIUS);
  }

  function pickRandom() {
    if (results.length === 0) {
      setPickedRestaurant(null);
      return;
    }

    const randomIndex = Math.floor(Math.random() * results.length);
    setPickedRestaurant(results[randomIndex]);
    navigate('/result');
  }

  function toggleRestaurantForVote(restaurant) {
    setShareLink('');
    setVoteSessionError('');
    setSelectedRestaurants((current) => {
      const isSelected = current.some((item) => item.id === restaurant.id);
      return isSelected
        ? current.filter((item) => item.id !== restaurant.id)
        : [...current, restaurant];
    });
  }

  async function createGroupVote() {
    if (selectedRestaurants.length < 2) {
      setVoteSessionError(text.needRestaurants);
      return;
    }

    setIsCreatingVote(true);
    setVoteSessionError('');

    try {
      const shareCode = createShareCode();
      const { data: session, error: sessionError } = await supabase
        .from('voting_sessions')
        .insert({
          title: sessionTitle.trim() || text.sessionTitlePlaceholder,
          share_code: shareCode,
        })
        .select()
        .single();

      if (sessionError) {
        throw sessionError;
      }

      const restaurantRows = selectedRestaurants.map((restaurant) => ({
        session_id: session.id,
        restaurant_id: restaurant.id,
        name: restaurant.name,
        address: restaurant.address,
        cuisine: restaurant.cuisine,
        area: restaurant.area,
        rating: restaurant.rating,
        price_level: restaurant.priceLevel === 'unknown' ? null : restaurant.priceLevel,
        google_maps_url: restaurant.googleMapsUrl,
        description: restaurant.description,
      }));

      const { error: restaurantsError } = await supabase
        .from('session_restaurants')
        .insert(restaurantRows);

      if (restaurantsError) {
        throw restaurantsError;
      }

      setShareLink(`${window.location.origin}/vote/${shareCode}`);
      setSelectedRestaurants([]);
      setSessionTitle('');
    } catch (error) {
      console.error('Create group vote failed:', error);
      setVoteSessionError(text.createVoteError);
    } finally {
      setIsCreatingVote(false);
    }
  }

  function useMyLocation() {
    setLocationError('');

    if (!navigator.geolocation) {
      setLocationError(text.locationNotSupported);
      return;
    }

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          latitude: String(position.coords.latitude),
          longitude: String(position.coords.longitude),
        });
        setSearchRadius(DEFAULT_SEARCH_RADIUS);
        setPickedRestaurant(null);
        setIsLocating(false);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError(text.locationPermissionDenied);
        } else {
          setLocationError(text.locationUnavailable);
        }

        setIsLocating(false);
      },
      {
        enableHighAccuracy: false,
        maximumAge: 5 * 60 * 1000,
        timeout: 10000,
      }
    );
  }

  return (
    <div className="app-shell" data-theme={theme} dir={isArabic ? 'rtl' : 'ltr'}>
      <header className="topbar">
        <Link className="brand" to="/">
          <span className="brand-mark">Y</span>
          <span>YallaEat</span>
        </Link>
        <div className="top-actions">
          <nav className="nav-actions" aria-label="Main navigation">
            <NavLink to="/" end>
              {text.home}
            </NavLink>
            <NavLink to="/search">{text.search}</NavLink>
          </nav>

          <div className="toggle-group" aria-label="Language">
            <button
              className={language === 'en' ? 'active' : ''}
              type="button"
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
            <button
              className={language === 'ar' ? 'active' : ''}
              type="button"
              onClick={() => setLanguage('ar')}
            >
              AR
            </button>
          </div>

          <div className="toggle-group" aria-label="Theme">
            <button
              className={theme === 'light' ? 'active' : ''}
              type="button"
              onClick={() => setTheme('light')}
            >
              {text.light}
            </button>
            <button
              className={theme === 'dark' ? 'active' : ''}
              type="button"
              onClick={() => setTheme('dark')}
            >
              {text.dark}
            </button>
          </div>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<HomePage text={text} />} />
        <Route
          path="/search"
          element={
            <SearchPage
              areas={areas}
              cities={cities}
              cuisines={cuisines}
              errorMessage={errorMessage}
              filters={filters}
              isCreatingVote={isCreatingVote}
              isLoading={isLoading}
              isLocating={isLocating}
              locationError={locationError}
              onCreateGroupVote={createGroupVote}
              onPickRandom={pickRandom}
              onReset={resetFilters}
              onSearchWider={() => setSearchRadius(WIDE_SEARCH_RADIUS)}
              onToggleRestaurant={toggleRestaurantForVote}
              onUpdateFilter={updateFilter}
              onUpdateSessionTitle={setSessionTitle}
              onUseMyLocation={useMyLocation}
              results={results}
              selectedRestaurants={selectedRestaurants}
              sessionTitle={sessionTitle}
              shareLink={shareLink}
              searchRadius={searchRadius}
              text={text}
              userLocation={userLocation}
              voteSessionError={voteSessionError}
            />
          }
        />
        <Route
          path="/result"
          element={<ResultPage pickedRestaurant={pickedRestaurant} text={text} />}
        />
        <Route path="/vote/:shareCode" element={<VotePage text={text} />} />
        <Route path="/vote/:shareCode/results" element={<VoteResultsPage text={text} />} />
      </Routes>

      <footer className="app-footer">{text.footerAttribution}</footer>
    </div>
  );
}

function HomePage({ text }) {
  return (
    <main className="home-page">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">{text.heroEyebrow}</p>
          <h1>{text.heroTitle}</h1>
          <p>{text.heroText}</p>
          <Link className="primary-action link-action" to="/search">
            {text.startSearching}
          </Link>
        </div>
        <div className="hero-panel" aria-label="Featured restaurants preview">
          <div className="mini-card">
            <span>{text.premiumPick}</span>
            <strong>Riyadh Front Sushi</strong>
            <small>Sushi - Riyadh Front - $$$</small>
          </div>
          <div className="mini-card">
            <span>{text.quickBite}</span>
            <strong>Tahlia Shawarma Bar</strong>
            <small>Shawarma - Tahlia - $</small>
          </div>
          <div className="mini-card">
            <span>{text.weekendMood}</span>
            <strong>Hittin Steak Room</strong>
            <small>Steak - Hittin - $$$</small>
          </div>
        </div>
      </section>
    </main>
  );
}

function SearchPage({
  areas,
  cities,
  cuisines,
  errorMessage,
  filters,
  isCreatingVote,
  isLoading,
  isLocating,
  locationError,
  onCreateGroupVote,
  onPickRandom,
  onReset,
  onSearchWider,
  onToggleRestaurant,
  onUpdateFilter,
  onUpdateSessionTitle,
  onUseMyLocation,
  results,
  selectedRestaurants,
  sessionTitle,
  shareLink,
  searchRadius,
  text,
  userLocation,
  voteSessionError,
}) {
  return (
    <main className="search-page">
      <section className="search-header">
        <div>
          <p className="eyebrow">{text.search}</p>
          <h1>{text.searchTitle}</h1>
        </div>
        <button className="ghost-action" type="button" onClick={onReset}>
          {text.reset}
        </button>
      </section>

      <section className="search-layout">
        <form className="filter-form">
          <FilterSelect
            label={text.city}
            name="city"
            options={cities}
            placeholder={text.anyCity}
            value={filters.city}
            onChange={onUpdateFilter}
          />
          <FilterSelect
            label={text.area}
            name="area"
            options={areas}
            placeholder={text.anyArea}
            value={filters.area}
            onChange={onUpdateFilter}
          />
          <FilterSelect
            label={text.cuisine}
            name="cuisine"
            options={cuisines}
            placeholder={text.anyCuisine}
            value={filters.cuisine}
            onChange={onUpdateFilter}
          />
          <label>
            {text.budget}
            <select name="budget" value={filters.budget} onChange={onUpdateFilter}>
              <option value="">{text.anyBudget}</option>
              <option value="low">$</option>
              <option value="medium">$$</option>
              <option value="high">$$$</option>
            </select>
          </label>
        </form>

        <aside className="pick-panel">
          <span>{isLoading ? text.searching : `${results.length} ${text.matches}`}</span>
          <h2>{text.needDecision}</h2>
          <p>{text.decisionText}</p>
          <button
            className="primary-action"
            type="button"
            onClick={onPickRandom}
            disabled={isLoading || results.length === 0}
          >
            {isLoading ? text.searching : text.pickForMe}
          </button>
        </aside>
      </section>

      <div className="location-row">
        <button
          className="ghost-action"
          type="button"
          onClick={onUseMyLocation}
          disabled={isLocating || isLoading}
        >
          {isLocating ? text.locationSearching : text.useMyLocation}
        </button>
        <button
          className="ghost-action"
          type="button"
          onClick={onSearchWider}
          disabled={isLoading || searchRadius >= WIDE_SEARCH_RADIUS}
        >
          {text.searchWiderArea}
        </button>
        {userLocation && <span>{text.locationActive}</span>}
        {searchRadius >= WIDE_SEARCH_RADIUS && <span>{text.widerAreaActive}</span>}
      </div>

      <VotingBuilder
        isCreatingVote={isCreatingVote}
        onCreateGroupVote={onCreateGroupVote}
        onUpdateSessionTitle={onUpdateSessionTitle}
        selectedRestaurants={selectedRestaurants}
        sessionTitle={sessionTitle}
        shareLink={shareLink}
        text={text}
        voteSessionError={voteSessionError}
      />

      <p className="source-note">
        {text.searchDataNote} {text.mapNote}
      </p>

      {locationError && <p className="error-message">{locationError}</p>}
      {errorMessage && <p className="error-message">{errorMessage}</p>}

      <section className="results-grid" aria-live="polite">
        {isLoading ? (
          <div className="empty-state">
            <h2>{text.searchingRestaurants}</h2>
            <p>{text.findingMatches}</p>
          </div>
        ) : results.length > 0 ? (
          results.map((restaurant) => (
            <RestaurantCard
              isSelected={selectedRestaurants.some((item) => item.id === restaurant.id)}
              key={restaurant.id}
              onToggleRestaurant={onToggleRestaurant}
              restaurant={restaurant}
              text={text}
            />
          ))
        ) : (
          <div className="empty-state">
            <h2>{text.noRestaurants}</h2>
            <p>{text.widerSearch}</p>
          </div>
        )}
      </section>
    </main>
  );
}

function FilterSelect({ label, name, options, placeholder, value, onChange }) {
  return (
    <label>
      {label}
      <select name={name} value={value} onChange={onChange}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function VotingBuilder({
  isCreatingVote,
  onCreateGroupVote,
  onUpdateSessionTitle,
  selectedRestaurants,
  sessionTitle,
  shareLink,
  text,
  voteSessionError,
}) {
  return (
    <section className="vote-builder">
      <div>
        <p className="eyebrow">{text.groupVote}</p>
        <h2>{text.groupVote}</h2>
        <p>{text.groupVoteText}</p>
      </div>

      <label>
        {text.sessionTitle}
        <input
          placeholder={text.sessionTitlePlaceholder}
          type="text"
          value={sessionTitle}
          onChange={(event) => onUpdateSessionTitle(event.target.value)}
        />
      </label>

      <div className="vote-builder-actions">
        <span>
          {selectedRestaurants.length} {text.selectedCount}
        </span>
        <button
          className="primary-action"
          type="button"
          onClick={onCreateGroupVote}
          disabled={isCreatingVote}
        >
          {isCreatingVote ? text.creatingVote : text.createGroupVote}
        </button>
      </div>

      {voteSessionError && <p className="error-message">{voteSessionError}</p>}

      {shareLink && (
        <div className="share-box">
          <strong>{text.voteLinkReady}</strong>
          <input readOnly value={shareLink} />
          <div className="result-actions">
            <Link className="ghost-action link-action" to={new URL(shareLink).pathname}>
              {text.openVoteLink}
            </Link>
            <a
              className="whatsapp-action link-action"
              href={buildWhatsAppUrl(shareLink)}
              target="_blank"
              rel="noreferrer"
            >
              {text.shareVoteWhatsApp}
            </a>
          </div>
        </div>
      )}
    </section>
  );
}

function RestaurantCard({ isSelected, onToggleRestaurant, restaurant, text }) {
  return (
    <article className={`restaurant-card ${isSelected ? 'selected-card' : ''}`}>
      <div>
        <p>{restaurant.cuisine}</p>
        <h2>{restaurant.name}</h2>
      </div>
      <p>{descriptionLabel(restaurant, text)}</p>
      <dl>
        <div>
          <dt>{text.area}</dt>
          <dd>{restaurant.area}</dd>
        </div>
        <div>
          <dt>{text.rating}</dt>
          <dd>{ratingLabel(restaurant.rating, text)}</dd>
        </div>
        <div>
          <dt>{text.budget}</dt>
          <dd>{priceLevelLabel(restaurant.priceLevel, text)}</dd>
        </div>
      </dl>
      <div className="card-actions">
        <button className="ghost-action" type="button" onClick={() => onToggleRestaurant(restaurant)}>
          {isSelected ? text.selectedForVote : text.addToVote}
        </button>
        <a
          className="map-link"
          href={restaurant.googleMapsUrl}
          target="_blank"
          rel="noreferrer"
        >
          {text.openGoogleMaps}
        </a>
      </div>
    </article>
  );
}

function ResultPage({ pickedRestaurant, text }) {
  if (!pickedRestaurant) {
    return (
      <main className="result-page">
        <section className="result-panel">
          <p className="eyebrow">{text.result}</p>
          <h1>{text.noPickTitle}</h1>
          <p>{text.noPickText}</p>
          <Link className="primary-action link-action" to="/search">
            {text.backToSearch}
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="result-page">
      <RestaurantResultPanel pickedRestaurant={pickedRestaurant} text={text} />
    </main>
  );
}

function RestaurantResultPanel({ pickedRestaurant, text }) {
  return (
    <section className="result-panel">
      <p className="eyebrow">{text.yourPick}</p>
      <h1>{pickedRestaurant.name}</h1>
      <p>{descriptionLabel(pickedRestaurant, text)}</p>

      <div className="result-meta">
        <span>{pickedRestaurant.area}</span>
        <span>{pickedRestaurant.cuisine}</span>
        <span>{priceLevelLabel(pickedRestaurant.priceLevel, text)}</span>
      </div>

      <dl>
        <div>
          <dt>{text.address}</dt>
          <dd>{pickedRestaurant.address}</dd>
        </div>
        <div>
          <dt>{text.rating}</dt>
          <dd>{ratingLabel(pickedRestaurant.rating, text)}</dd>
        </div>
      </dl>

      <div className="result-actions">
        <a
          className="primary-action link-action"
          href={pickedRestaurant.googleMapsUrl}
          target="_blank"
          rel="noreferrer"
        >
          {text.openGoogleMaps}
        </a>
        <a
          className="whatsapp-action link-action"
          href={whatsappShareUrl(pickedRestaurant)}
          target="_blank"
          rel="noreferrer"
        >
          {text.shareWhatsApp}
        </a>
        <Link className="ghost-action link-action" to="/search">
          {text.searchAgain}
        </Link>
      </div>
    </section>
  );
}

function VotePage({ text }) {
  const { shareCode } = useParams();
  const [session, setSession] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [voterName, setVoterName] = useState('');
  const [selectedRestaurantId, setSelectedRestaurantId] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isLoadingVote, setIsLoadingVote] = useState(true);
  const [isSavingVote, setIsSavingVote] = useState(false);

  useEffect(() => {
    loadVotingSession(shareCode).then(({ sessionData, restaurantRows, error }) => {
      if (error) {
        setStatusMessage(text.sessionMissing);
      } else {
        setSession(sessionData);
        setRestaurants(restaurantRows);
        setSelectedRestaurantId(restaurantRows[0]?.id || '');
        if (localStorage.getItem(voteStorageKey(shareCode))) {
          setStatusMessage(text.alreadyVoted);
        }
      }
      setIsLoadingVote(false);
    });
  }, [shareCode, text.alreadyVoted, text.sessionMissing]);

  async function submitVote(event) {
    event.preventDefault();

    if (localStorage.getItem(voteStorageKey(shareCode))) {
      setStatusMessage(text.alreadyVoted);
      return;
    }

    setIsSavingVote(true);
    setStatusMessage('');

    const voterToken = getOrCreateVoterToken(shareCode);
    const { error } = await supabase.from('votes').insert({
      session_id: session.id,
      session_restaurant_id: selectedRestaurantId,
      voter_name: voterName.trim(),
      voter_token: voterToken,
    });

    if (error) {
      console.error('Save vote failed:', error.message, error);
      if (isDuplicateVoteError(error)) {
        localStorage.setItem(
          voteStorageKey(shareCode),
          JSON.stringify({ token: voterToken, sessionRestaurantId: selectedRestaurantId })
        );
        setStatusMessage(text.duplicateVote);
      } else {
        setStatusMessage(text.voteError);
      }
    } else {
      localStorage.setItem(
        voteStorageKey(shareCode),
        JSON.stringify({ token: voterToken, sessionRestaurantId: selectedRestaurantId })
      );
      setStatusMessage(text.voteSaved);
    }

    setIsSavingVote(false);
  }

  if (isLoadingVote) {
    return <LoadingPanel text={text.loadingVote} />;
  }

  if (!session) {
    return <LoadingPanel text={text.sessionMissing} />;
  }

  const alreadyVoted = Boolean(localStorage.getItem(voteStorageKey(shareCode)));

  return (
    <main className="vote-page">
      <section className="vote-panel">
        <p className="eyebrow">{text.votePageTitle}</p>
        <h1>{session.title}</h1>
        <form className="vote-form" onSubmit={submitVote}>
          <label>
            {text.enterName}
            <input
              disabled={alreadyVoted}
              placeholder={text.namePlaceholder}
              required
              type="text"
              value={voterName}
              onChange={(event) => setVoterName(event.target.value)}
            />
          </label>

          <div className="vote-options">
            {restaurants.map((restaurant) => (
              <label className="vote-option" key={restaurant.id}>
                <input
                  checked={selectedRestaurantId === restaurant.id}
                  disabled={alreadyVoted}
                  name="restaurant"
                  type="radio"
                  value={restaurant.id}
                  onChange={(event) => setSelectedRestaurantId(event.target.value)}
                />
                <span>
                  <strong>{restaurant.name}</strong>
                  <small>
                    {restaurant.area} · {restaurant.cuisine}
                  </small>
                </span>
              </label>
            ))}
          </div>

          <button
            className="primary-action"
            disabled={alreadyVoted || isSavingVote || !selectedRestaurantId}
            type="submit"
          >
            {isSavingVote ? text.searching : text.voteNow}
          </button>
        </form>

        {statusMessage && <p className="source-note">{statusMessage}</p>}

        <div className="result-actions">
          <Link className="ghost-action link-action" to={`/vote/${shareCode}/results`}>
            {text.viewResults}
          </Link>
          <a
            className="whatsapp-action link-action"
            href={buildWhatsAppUrl(window.location.href)}
            target="_blank"
            rel="noreferrer"
          >
            {text.shareVoteWhatsApp}
          </a>
        </div>
      </section>
    </main>
  );
}

function VoteResultsPage({ text }) {
  const { shareCode } = useParams();
  const [session, setSession] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [votes, setVotes] = useState([]);
  const [isLoadingResults, setIsLoadingResults] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    loadVotingSession(shareCode).then(async ({ sessionData, restaurantRows, error }) => {
      if (error) {
        setStatusMessage(text.sessionMissing);
        setIsLoadingResults(false);
        return;
      }

      const { data: voteRows, error: votesError } = await supabase
        .from('votes')
        .select('*')
        .eq('session_id', sessionData.id);

      if (votesError) {
        setStatusMessage(text.voteError);
      }

      setSession(sessionData);
      setRestaurants(restaurantRows);
      setVotes(voteRows || []);
      setIsLoadingResults(false);
    });
  }, [shareCode, text.sessionMissing, text.voteError]);

  if (isLoadingResults) {
    return <LoadingPanel text={text.loadingVote} />;
  }

  if (!session) {
    return <LoadingPanel text={statusMessage || text.sessionMissing} />;
  }

  const results = buildVoteResults(restaurants, votes);
  const winner = results[0];

  return (
    <main className="vote-page">
      <section className="vote-panel">
        <p className="eyebrow">{text.resultsTitle}</p>
        <h1>{session.title}</h1>

        {winner && votes.length > 0 ? (
          <div className="winner-box">
            <span>{text.winner}</span>
            <strong>{winner.name}</strong>
          </div>
        ) : (
          <p className="source-note">{text.noVotesYet}</p>
        )}

        <div className="results-list">
          {results.map((result) => (
            <article className="result-row" key={result.id}>
              <div>
                <strong>{result.name}</strong>
                <span>
                  {result.voteCount} {text.votes} · {result.percent}%
                </span>
              </div>
              <div className="result-bar">
                <span style={{ width: `${result.percent}%` }} />
              </div>
            </article>
          ))}
        </div>

        <div className="result-actions">
          <Link className="ghost-action link-action" to={`/vote/${shareCode}`}>
            {text.votePageTitle}
          </Link>
          <a
            className="whatsapp-action link-action"
            href={buildWhatsAppUrl(`${window.location.origin}/vote/${shareCode}`)}
            target="_blank"
            rel="noreferrer"
          >
            {text.shareVoteWhatsApp}
          </a>
        </div>
      </section>
    </main>
  );
}

function LoadingPanel({ text }) {
  return (
    <main className="vote-page">
      <section className="vote-panel">
        <p>{text}</p>
      </section>
    </main>
  );
}

async function loadVotingSession(shareCode) {
  const { data: sessionData, error: sessionError } = await supabase
    .from('voting_sessions')
    .select('*')
    .eq('share_code', shareCode)
    .single();

  if (sessionError || !sessionData) {
    return { error: sessionError || new Error('Missing session') };
  }

  const { data: rows, error: restaurantsError } = await supabase
    .from('session_restaurants')
    .select('*')
    .eq('session_id', sessionData.id)
    .order('created_at', { ascending: true });

  if (restaurantsError) {
    return { error: restaurantsError };
  }

  return {
    sessionData,
    restaurantRows: (rows || []).map(normalizeSessionRestaurant),
  };
}

function normalizeSessionRestaurant(row) {
  return {
    id: row.id,
    restaurantId: row.restaurant_id,
    name: row.name,
    address: row.address,
    cuisine: row.cuisine,
    area: row.area,
    rating: row.rating,
    priceLevel: row.price_level ?? 'unknown',
    googleMapsUrl: row.google_maps_url,
    description: row.description,
  };
}

function buildVoteResults(restaurants, votes) {
  const totalVotes = votes.length;

  return restaurants
    .map((restaurant) => {
      const voteCount = votes.filter((vote) => vote.session_restaurant_id === restaurant.id).length;
      const percent = totalVotes === 0 ? 0 : Math.round((voteCount / totalVotes) * 100);

      return {
        ...restaurant,
        voteCount,
        percent,
      };
    })
    .sort((a, b) => b.voteCount - a.voteCount || a.name.localeCompare(b.name));
}

function getFallbackResults(filters) {
  return fallbackRestaurants
    .filter((restaurant) => {
      return (
        (!filters.city || restaurant.city === filters.city) &&
        (!filters.area || restaurant.area === filters.area) &&
        (!filters.cuisine || restaurant.cuisine === filters.cuisine) &&
        (!filters.budget || restaurant.budget === filters.budget)
      );
    })
    .map(toSearchResult);
}

function toSearchResult(restaurant) {
  return {
    id: `fallback-${restaurant.id}`,
    name: restaurant.name,
    area: restaurant.area,
    cuisine: restaurant.cuisine,
    budget: restaurant.budget,
    address: restaurant.address,
    rating: restaurant.rating,
    priceLevel: budgetToPriceLevel(restaurant.budget),
    googleMapsUrl: restaurant.googleMapsUrl,
    description: restaurant.description,
  };
}

function budgetToPriceLevel(budget) {
  if (budget === 'low') return 1;
  if (budget === 'medium') return 2;
  return 3;
}

function priceLevelLabel(priceLevel, text) {
  if (priceLevel === 'unknown') {
    return text.unknown;
  }

  return '$'.repeat(priceLevel || 1);
}

function ratingLabel(rating, text) {
  return rating === null ? text.notRated : rating;
}

function descriptionLabel(restaurant, text) {
  if (restaurant.description?.startsWith('Nearby food place in ')) {
    return text === translations.ar
      ? `مكان طعام قريب في ${restaurant.area}.`
      : restaurant.description;
  }

  return restaurant.description;
}

function createShareCode() {
  return Math.random().toString(36).slice(2, 8);
}

function createVoterToken() {
  return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

function getOrCreateVoterToken(shareCode) {
  const key = voteTokenStorageKey(shareCode);
  const existingToken = localStorage.getItem(key);

  if (existingToken) {
    return existingToken;
  }

  const token = createVoterToken();
  localStorage.setItem(key, token);
  return token;
}

function isDuplicateVoteError(error) {
  return error.code === '23505' || error.message.toLowerCase().includes('duplicate');
}

function voteStorageKey(shareCode) {
  return `yallaeat_vote_${shareCode}`;
}

function voteTokenStorageKey(shareCode) {
  return `yallaeat_voter_token_${shareCode}`;
}

function whatsappShareUrl(restaurant) {
  const message = `YallaEat picked ${restaurant.name} in ${restaurant.area}. ${restaurant.googleMapsUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

function buildWhatsAppUrl(link) {
  return `https://wa.me/?text=${encodeURIComponent(link)}`;
}

export default App;
