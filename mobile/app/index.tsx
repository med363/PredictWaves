import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
type Place = { id: string; name: string; admin1: string; country: string; latitude: number; longitude: number };
type Hour = { time: string; waveHeight: number; wavePeriod: number | null; elevated: boolean };
type Window = { startsAt: string; endsAt: string; durationHours: number; peakHeight: number };
type SwimDay = { date: string; hijriDay: number; hijriMonth: string; hijriYear: string; cycleDay: number; calendarSwimDay: boolean; peakWaveMetres: number; averageWaveMetres: number };
type Forecast = { location: { name: string }; timezone: string; updatedAt: string; thresholdMetres: number; source: string; hours: Hour[]; riskWindows: Window[]; swimOutlook: SwimDay[]; guidance: string };
const clock = (value: string, timezone: string) => new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', timeZone: timezone }).format(new Date(value));
const dayLabel = (value: string, timezone: string) => new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', timeZone: timezone }).format(new Date(value));

export default function Home() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [place, setPlace] = useState<Place | null>(null);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return; }
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(API_URL + '/locations/search?q=' + encodeURIComponent(query.trim()));
        if (!response.ok) throw new Error('Search failed');
        setResults(await response.json()); setError('');
      } catch { setResults([]); setError('Could not search locations. Check the API connection.'); }
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  const loadForecast = async (selected: Place) => {
    setPlace(selected); setQuery(''); setResults([]); setForecast(null); setBusy(true); setError('');
    try {
      const url = API_URL + '/forecast?latitude=' + selected.latitude + '&longitude=' + selected.longitude + '&name=' + encodeURIComponent(selected.name);
      const response = await fetch(url);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Forecast unavailable');
      setForecast(data);
    } catch (e) { setError(e instanceof Error ? e.message : 'Forecast unavailable.'); }
    finally { setBusy(false); }
  };
  const nextWindow = useMemo(() => forecast?.riskWindows.find((w) => new Date(w.endsAt).getTime() >= Date.now()) || null, [forecast]);
  const upcoming = useMemo(() => forecast?.hours.filter((h) => new Date(h.time).getTime() >= Date.now()).slice(0, 18) || [], [forecast]);
  return <SafeAreaView style={s.safe}><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    <View style={s.topline}><View style={s.mark}><Text style={s.markIcon}>≈</Text></View><Text style={s.brand}>SEASAFE</Text><Text style={s.tag}>COASTAL OUTLOOK</Text></View>
    <Text style={s.eyebrow}>PLAN AHEAD, STAY CLEAR</Text><Text style={s.title}>Know what’s{"\n"}coming ashore.</Text>
    <Text style={s.subtitle}>Wave conditions and timing for your stretch of coast.</Text>
    <View style={s.searchWrap}><Text style={s.searchIcon}>⌕</Text><TextInput value={query} onChangeText={setQuery} placeholder="Search a beach or coastal town" placeholderTextColor="#829398" style={s.search} />{!!query && <Pressable onPress={() => setQuery('')}><Text style={s.clear}>×</Text></Pressable>}</View>
    {results.length > 0 && <View style={s.results}>{results.map((item) => <Pressable key={item.id} onPress={() => loadForecast(item)} style={s.result}><View style={s.pin}><Text style={s.pinText}>⌖</Text></View><View style={{ flex: 1 }}><Text style={s.resultName}>{item.name}</Text><Text style={s.resultMeta}>{[item.admin1, item.country].filter(Boolean).join(', ')}</Text></View><Text style={s.chevron}>›</Text></Pressable>)}</View>}
    {error ? <Text style={s.error}>{error}</Text> : null}
    {!place && <View style={s.empty}><View style={s.sun}><Text style={s.sunText}>☼</Text></View><Text style={s.emptyTitle}>Your coast, at a glance</Text><Text style={s.emptyText}>Search for a coastal town to see when larger waves may arrive and how long conditions could last.</Text><View style={s.rule} /><Text style={s.footLabel}>10-DAY MARINE + HIJRI OUTLOOK</Text></View>}
    {place && <><View style={s.locationRow}><View><Text style={s.label}>YOUR COAST</Text><Text style={s.placeName}>{place.name}</Text></View><View style={s.live}><View style={s.dot}/><Text style={s.liveText}>10 DAY OUTLOOK</Text></View></View>
      {busy ? <View style={s.loading}><ActivityIndicator color="#087f83"/><Text style={s.loadingText}>Reading the sea…</Text></View> : forecast && <>
        <View style={[s.hero, nextWindow ? s.risk : s.calm]}><View style={s.heroTop}><Text style={s.heroLabel}>{nextWindow ? 'ELEVATED WAVES EXPECTED' : 'NO ELEVATED PERIOD AHEAD'}</Text><Text style={s.waveGlyph}>〰</Text></View>
          {nextWindow ? <><Text style={s.arrivalCaption}>WAVE PERIOD STARTS</Text><Text style={s.arrival}>{clock(nextWindow.startsAt, forecast.timezone)}</Text><View style={s.divider}/><View style={s.metrics}>
            <View><Text style={s.metricLabel}>EST. DURATION</Text><Text style={s.metricValue}>{nextWindow.durationHours} <Text style={s.metricUnit}>hrs</Text></Text></View>
            <View><Text style={s.metricLabel}>PEAK WAVE</Text><Text style={s.metricValue}>{nextWindow.peakHeight.toFixed(1)} <Text style={s.metricUnit}>m</Text></Text></View>
            <View><Text style={s.metricLabel}>UNTIL</Text><Text style={s.metricValue}>{clock(nextWindow.endsAt, forecast.timezone)}</Text></View>
          </View></> : <><Text style={s.calmTitle}>Calmer conditions ahead</Text><Text style={s.calmBody}>No hourly wave heights at or above {forecast.thresholdMetres} m are forecast in the next 10 days.</Text></>}
        </View>
        <View style={s.notice}><Text style={s.noticeIcon}>!</Text><Text style={s.noticeText}>Forecast guidance only. Always follow local beach flags and official warnings.</Text></View>
        <View style={s.calendarHead}><View><Text style={s.label}>HIJRI CYCLE OUTLOOK</Text><Text style={s.sectionTitle}>10-day swim calendar</Text></View></View>
        <Text style={s.calendarIntro}>Estimated Hijri dates. Day 1 starts at cycle day 6: 10 perfect days, then 5 not perfect.</Text>
        {forecast.swimOutlook.map((day) => <View key={day.date} style={s.swimRow}>
          <View style={s.swimDate}><Text style={s.swimWeekday}>{dayLabel(day.date + 'T12:00:00Z', forecast.timezone)}</Text><Text style={s.swimHijri}>Hijri {day.hijriDay} {day.hijriMonth}</Text></View>
          <View style={s.swimRight}><View style={[s.swimBadge, day.calendarSwimDay ? s.swimBadgeGood : s.swimBadgeBad]}><Text style={[s.swimBadgeText, day.calendarSwimDay ? s.swimTextGood : s.swimTextBad]}>{day.calendarSwimDay ? 'PERFECT' : 'NOT PERFECT'}</Text></View><Text style={s.swimWave}>Cycle {day.cycleDay}/15 · max {day.peakWaveMetres.toFixed(1)} m</Text></View>
        </View>)}
        <Text style={s.calendarNote}>The Hijri label follows your calendar rule; it is not a safety guarantee. Check the wave forecast and local beach warnings.</Text>
        <View style={s.sectionHead}><View><Text style={s.label}>THE NEXT HOURS</Text><Text style={s.sectionTitle}>Hourly waves</Text></View><Text style={s.unitTag}>METRES</Text></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>{upcoming.map((hour, i) => <View key={hour.time} style={[s.hourCard, hour.elevated && s.hourRisk]}><Text style={s.hourTime}>{i === 0 ? 'NOW' : clock(hour.time, forecast.timezone)}</Text><Text style={[s.waveNumber, hour.elevated && s.waveRisk]}>{hour.waveHeight.toFixed(1)}<Text style={s.smallUnit}>m</Text></Text><View style={s.track}><View style={[s.fill, { height: Math.min(100, Math.max(10, hour.waveHeight / 3 * 100)) + '%' }, hour.elevated && s.fillRisk]}/></View><Text style={s.period}>{hour.wavePeriod ? hour.wavePeriod.toFixed(0) + 's' : '—'}</Text></View>)}</ScrollView>
        <View style={s.sectionHead}><View><Text style={s.label}>LOOKING AHEAD</Text><Text style={s.sectionTitle}>Wave windows</Text></View></View>
        {forecast.riskWindows.length === 0 ? <View style={s.noWindows}><Text style={s.noWindowsText}>No elevated wave windows forecast in the next 10 days.</Text></View> : forecast.riskWindows.map((w) => <View key={w.startsAt} style={s.windowRow}><View style={s.windowDate}><Text style={s.windowDay}>{dayLabel(w.startsAt, forecast.timezone)}</Text><Text style={s.windowTime}>{clock(w.startsAt, forecast.timezone)}</Text></View><View style={s.windowBar}/><View style={s.windowDetails}><Text style={s.windowDuration}>{w.durationHours} hour{w.durationHours === 1 ? '' : 's'}</Text><Text style={s.windowPeak}>Peak {w.peakHeight.toFixed(1)} m</Text></View></View>)}
        <Text style={s.footer}>Data: {forecast.source} · Updated {new Date(forecast.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</Text>
      </>}
    </>}
  </ScrollView></SafeAreaView>;
}

const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:'#f5f7f4'},page:{paddingHorizontal:23,paddingBottom:44},
  topline:{height:52,flexDirection:'row',alignItems:'center',marginBottom:36},mark:{width:32,height:32,borderRadius:10,backgroundColor:'#087f83',alignItems:'center',justifyContent:'center',marginRight:9},markIcon:{color:'white',fontSize:23,fontWeight:'700',marginTop:-3},brand:{color:'#16383b',fontSize:14,letterSpacing:2.2,fontWeight:'800'},tag:{marginLeft:'auto',color:'#7a8c8d',letterSpacing:1.1,fontSize:9,fontWeight:'700'},
  eyebrow:{color:'#087f83',letterSpacing:2.2,fontSize:10,fontWeight:'800',marginBottom:11},title:{fontSize:39,lineHeight:42,letterSpacing:-1.6,color:'#173739',fontWeight:'700'},subtitle:{fontSize:14,lineHeight:21,color:'#687d7e',marginTop:11,marginBottom:22},
  searchWrap:{height:54,backgroundColor:'#fff',borderRadius:14,borderWidth:1,borderColor:'#e2eae7',flexDirection:'row',alignItems:'center',paddingHorizontal:15},searchIcon:{fontSize:25,color:'#087f83',marginRight:9},search:{flex:1,fontSize:14,color:'#183a3b',paddingVertical:0},clear:{fontSize:24,color:'#718587',paddingLeft:8},
  results:{backgroundColor:'white',borderRadius:14,marginTop:7,paddingHorizontal:12,borderWidth:1,borderColor:'#e6edeb'},result:{minHeight:58,flexDirection:'row',alignItems:'center',borderBottomColor:'#edf1ef',borderBottomWidth:1,gap:11},pin:{width:34,height:34,borderRadius:11,backgroundColor:'#e8f4f0',alignItems:'center',justifyContent:'center'},pinText:{color:'#087f83',fontSize:20},resultName:{color:'#183a3b',fontSize:14,fontWeight:'700'},resultMeta:{color:'#809092',fontSize:11,marginTop:3},chevron:{color:'#94a3a2',fontSize:23,paddingHorizontal:8},error:{color:'#a43c37',fontSize:12,marginTop:10},
  empty:{marginTop:25,padding:22,borderRadius:20,backgroundColor:'#e8f1ec',borderWidth:1,borderColor:'#dce9e1'},sun:{width:40,height:40,borderRadius:14,backgroundColor:'#d5e8df',alignItems:'center',justifyContent:'center',marginBottom:17},sunText:{color:'#087f83',fontSize:25},emptyTitle:{color:'#183a3b',fontSize:19,fontWeight:'700'},emptyText:{color:'#647b77',fontSize:13,lineHeight:20,marginTop:7},rule:{height:1,backgroundColor:'#d3e1da',marginVertical:17},footLabel:{color:'#78908a',fontSize:9,fontWeight:'800',letterSpacing:1.1},
  locationRow:{marginTop:29,marginBottom:13,flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between'},label:{color:'#788c8c',letterSpacing:1.5,fontSize:9,fontWeight:'800'},placeName:{marginTop:4,fontSize:25,color:'#183a3b',fontWeight:'700'},live:{flexDirection:'row',alignItems:'center',backgroundColor:'#e3efea',paddingHorizontal:9,paddingVertical:7,borderRadius:20,gap:5},dot:{width:6,height:6,borderRadius:3,backgroundColor:'#218e74'},liveText:{color:'#357b69',fontSize:8,letterSpacing:.8,fontWeight:'800'},
  loading:{height:190,justifyContent:'center',alignItems:'center',gap:12},loadingText:{color:'#66807f',fontSize:13},hero:{borderRadius:20,padding:20,overflow:'hidden'},risk:{backgroundColor:'#173f43'},calm:{backgroundColor:'#dceee7'},heroTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},heroLabel:{color:'#a8cfbf',fontSize:9,fontWeight:'800',letterSpacing:1.3},waveGlyph:{fontSize:27,color:'#8bd2bd',marginTop:-6},arrivalCaption:{marginTop:17,color:'#a7c5bb',fontSize:9,fontWeight:'700',letterSpacing:1.2},arrival:{color:'#fff',fontSize:46,fontWeight:'700',letterSpacing:-1.6},divider:{height:1,backgroundColor:'#416568',marginTop:15,marginBottom:15},metrics:{flexDirection:'row',justifyContent:'space-between'},metricLabel:{color:'#a8c1b9',fontSize:8,letterSpacing:1,fontWeight:'700',marginBottom:5},metricValue:{color:'#fff',fontWeight:'700',fontSize:17},metricUnit:{color:'#bdd5cd',fontWeight:'500',fontSize:12},calmTitle:{fontSize:22,color:'#1d4b46',fontWeight:'700',marginTop:17},calmBody:{color:'#55736c',fontSize:13,lineHeight:20,marginTop:7},
  notice:{marginTop:10,borderRadius:12,padding:12,backgroundColor:'#fbf2df',flexDirection:'row',gap:9,alignItems:'center'},noticeIcon:{color:'#a17019',fontSize:15,fontWeight:'800',width:20,height:20,textAlign:'center',borderRadius:10,backgroundColor:'#f5e3bb',overflow:'hidden'},noticeText:{flex:1,color:'#816326',fontSize:10,lineHeight:15},sectionHead:{marginTop:27,marginBottom:12,flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end'},sectionTitle:{color:'#183a3b',fontSize:19,fontWeight:'700',marginTop:4},unitTag:{color:'#8b9a99',fontSize:8,letterSpacing:1.1,fontWeight:'800',marginBottom:4},strip:{gap:8,paddingBottom:2},hourCard:{width:67,height:120,backgroundColor:'#fff',borderRadius:13,borderWidth:1,borderColor:'#e8eeeb',alignItems:'center',paddingTop:10},hourRisk:{borderColor:'#e8be9f',backgroundColor:'#fffaf4'},hourTime:{color:'#809090',fontSize:9,fontWeight:'700'},waveNumber:{color:'#244b4c',fontWeight:'700',fontSize:18,marginTop:6},waveRisk:{color:'#b35d35'},smallUnit:{fontSize:9,fontWeight:'500'},track:{height:25,width:9,backgroundColor:'#e6f1ed',borderRadius:5,justifyContent:'flex-end',overflow:'hidden',marginTop:5},fill:{backgroundColor:'#65b9a1',width:'100%',borderRadius:5},fillRisk:{backgroundColor:'#d98652'},period:{color:'#819191',fontSize:8,marginTop:5},
  calendarHead:{marginTop:27,marginBottom:12,flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end'},calendarIntro:{color:'#6e8280',fontSize:11,lineHeight:17,marginTop:-5,marginBottom:10},swimRow:{backgroundColor:'#fff',borderWidth:1,borderColor:'#e8eeeb',borderRadius:13,paddingHorizontal:13,paddingVertical:11,marginBottom:7,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},swimDate:{flex:1},swimWeekday:{color:'#244748',fontWeight:'700',fontSize:12},swimHijri:{color:'#849392',fontSize:10,marginTop:4},swimRight:{alignItems:'flex-end',gap:5},swimBadge:{borderRadius:12,paddingHorizontal:9,paddingVertical:5},swimBadgeGood:{backgroundColor:'#e2f2ea'},swimBadgeBad:{backgroundColor:'#fbebdf'},swimBadgeText:{fontSize:8,fontWeight:'800',letterSpacing:.4},swimTextGood:{color:'#28755d'},swimTextBad:{color:'#a65a3b'},swimWave:{color:'#748786',fontSize:9},calendarNote:{color:'#9a7135',fontSize:10,lineHeight:15,marginTop:7},
  noWindows:{backgroundColor:'#fff',borderRadius:13,padding:15,borderWidth:1,borderColor:'#e8eeeb'},noWindowsText:{fontSize:12,lineHeight:18,color:'#66807e'},windowRow:{backgroundColor:'#fff',borderRadius:13,borderWidth:1,borderColor:'#e8eeeb',padding:14,flexDirection:'row',alignItems:'center',marginBottom:8},windowDate:{width:82},windowDay:{fontSize:11,color:'#6c8280',fontWeight:'600'},windowTime:{fontSize:15,color:'#183a3b',fontWeight:'700',marginTop:4},windowBar:{width:3,height:30,borderRadius:2,backgroundColor:'#d7814e',marginHorizontal:14},windowDetails:{flex:1},windowDuration:{color:'#244748',fontWeight:'700',fontSize:13},windowPeak:{color:'#829392',fontSize:10,marginTop:3},footer:{color:'#97a4a2',fontSize:9,marginTop:15,textAlign:'center'},
});
