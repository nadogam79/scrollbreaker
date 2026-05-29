import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, Dimensions, Animated,
  PanResponder, TouchableOpacity, SafeAreaView, StatusBar,
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

const VIDEO_SOURCES = [
  require('../assets/videos/video1.mp4'),
  require('../assets/videos/video2.mp4'),
  require('../assets/videos/video3.mp4'),
  require('../assets/videos/video4.mp4'),
  require('../assets/videos/video5.mp4'),
  require('../assets/videos/video6.mp4'),
  require('../assets/videos/video7.mp4'),
  require('../assets/videos/video8.mp4'),
];

const ACCOUNTS = [
  { user: 'nature_world', caption: '자연의 아름다움 🌿', likes: '12.4만' },
  { user: 'travel_daily', caption: '여행의 설렘 ✈️', likes: '8.7만' },
  { user: 'foodie_korea', caption: '오늘의 맛집 🍜', likes: '23.1만' },
  { user: 'city_vibes', caption: '도시의 일상 🏙️', likes: '5.2만' },
  { user: 'adventure_kr', caption: '익스트림 스포츠 🏄', likes: '19.8만' },
  { user: 'music_vibes', caption: '음악과 함께 🎵', likes: '31.4만' },
  { user: 'art_studio', caption: '예술의 순간 🎨', likes: '7.6만' },
  { user: 'daily_life', caption: '일상의 소소함 ☀️', likes: '14.3만' },
];

const REST_DURATION = 20;
const REST_TRIGGER_INDEX = 4;
const REST_TRIGGER_MS = 4000;

const steppedEasing = (steps: number) => (t: number) =>
  Math.floor(t * steps) / steps;

type Phase = 'watching' | 'rest' | 'choice' | 'reentry-msg' | 'quit-msg';
type Props = { navigation: any; reentryCount: number; onReentry: () => void };

export default function VideoPlayerScreen({ navigation, reentryCount, onReentry }: Props) {
  const [phase, setPhase] = useState<Phase>('watching');
  const [restSecondsLeft, setRestSecondsLeft] = useState(REST_DURATION);
  const [liked, setLiked] = useState<boolean[]>(new Array(VIDEO_SOURCES.length).fill(false));

  const phaseRef = useRef<Phase>('watching');
  const indexRef = useRef(0);
  const isAnimating = useRef(false);
  const restTriggered = useRef(false);
  const translateY = useRef(new Animated.Value(0)).current;
  const videoRefs = useRef<(Video | null)[]>([]);
  const restInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { phaseRef.current = phase; }, [phase]);

  const animateToIndex = useCallback((next: number) => {
    const degraded = next >= 2;
    Animated.timing(translateY, {
      toValue: -next * SCREEN_HEIGHT,
      duration: degraded ? 380 : 280,
      easing: degraded ? steppedEasing(9) : (t: number) => 1 - Math.pow(1 - t, 3),
      useNativeDriver: false,
    }).start(() => {
      isAnimating.current = false;
      indexRef.current = next;
      videoRefs.current.forEach((v, i) => { if (i !== next) v?.pauseAsync(); });
      videoRefs.current[next]?.playAsync();
    });
  }, [translateY]);

  const goToIndex = useCallback((next: number) => {
    if (next < 0 || next >= VIDEO_SOURCES.length || isAnimating.current) return;
    isAnimating.current = true;
    animateToIndex(next);
  }, [animateToIndex]);

  const snapBack = useCallback(() => {
    Animated.spring(translateY, {
      toValue: -indexRef.current * SCREEN_HEIGHT,
      useNativeDriver: false, tension: 80, friction: 10,
    }).start(() => { isAnimating.current = false; });
  }, [translateY]);

  const goRef = useRef(goToIndex);
  const snapRef = useRef(snapBack);
  useEffect(() => { goRef.current = goToIndex; }, [goToIndex]);
  useEffect(() => { snapRef.current = snapBack; }, [snapBack]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        phaseRef.current === 'watching' &&
        Math.abs(g.dy) > 12 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        if (phaseRef.current !== 'watching') return;
        translateY.setValue(-indexRef.current * SCREEN_HEIGHT + g.dy * 0.7);
      },
      onPanResponderRelease: (_, g) => {
        if (phaseRef.current !== 'watching') return;
        if (g.dy < -50 || g.vy < -0.5) goRef.current(indexRef.current + 1);
        else if (g.dy > 50 || g.vy > 0.5) goRef.current(indexRef.current - 1);
        else snapRef.current();
      },
    })
  ).current;

  const handlePlaybackStatus = useCallback((status: any, videoIndex: number) => {
    if (!status.isLoaded) return;
    if (
      videoIndex === REST_TRIGGER_INDEX &&
      status.positionMillis >= REST_TRIGGER_MS &&
      !restTriggered.current &&
      phaseRef.current === 'watching'
    ) {
      restTriggered.current = true;
      videoRefs.current[REST_TRIGGER_INDEX]?.pauseAsync();
      setPhase('rest');
      setRestSecondsLeft(REST_DURATION);
    }
  }, []);

  useEffect(() => {
    if (phase !== 'rest') return;
    restInterval.current = setInterval(() => {
      setRestSecondsLeft((s) => {
        if (s <= 1) { clearInterval(restInterval.current!); setPhase('choice'); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => { clearInterval(restInterval.current!); };
  }, [phase]);

  const resetToStart = useCallback(() => {
    videoRefs.current.forEach((v) => v?.pauseAsync());
    indexRef.current = 0;
    restTriggered.current = false;
    translateY.setValue(0);
    setTimeout(() => { videoRefs.current[0]?.playFromPositionAsync(0); }, 100);
  }, [translateY]);

  const handleMoreVideos = useCallback(() => {
    onReentry();
    setPhase('reentry-msg');
    setTimeout(() => { resetToStart(); setPhase('watching'); }, 2500);
  }, [onReentry, resetToStart]);

  const handleQuit = useCallback(() => {
    setPhase('quit-msg');
    setTimeout(() => { resetToStart(); navigation.navigate('Home'); }, 2500);
  }, [navigation, resetToStart]);

  const progressPct = ((REST_DURATION - restSecondsLeft) / REST_DURATION) * 100;

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      {/* video stack */}
      <Animated.View
        style={[s.stack, { transform: [{ translateY }] }]}
        {...panResponder.panHandlers}
      >
        {VIDEO_SOURCES.map((src, i) => {
          const acct = ACCOUNTS[i];
          return (
            <View key={i} style={s.slide}>
              <Video
                ref={(r) => { videoRefs.current[i] = r; }}
                source={src}
                style={StyleSheet.absoluteFill}
                resizeMode={ResizeMode.COVER}
                isLooping
                isMuted
                shouldPlay={i === 0}
                onPlaybackStatusUpdate={(st) => handlePlaybackStatus(st, i)}
              />

              {/* bottom-fade gradient overlay */}
              <View style={s.fadeOverlay} />

              {/* right action bar */}
              <View style={s.sideBar}>
                {/* avatar */}
                <View style={s.avatar}>
                  <Text style={s.avatarText}>{acct.user[0].toUpperCase()}</Text>
                </View>
                <View style={s.followDot} />

                <View style={s.actionItem}>
                  <TouchableOpacity onPress={() => {
                    setLiked((prev) => {
                      const next = [...prev]; next[i] = !next[i]; return next;
                    });
                  }}>
                    <Text style={[s.actionIcon, liked[i] && s.likedIcon]}>
                      {liked[i] ? '❤️' : '🤍'}
                    </Text>
                  </TouchableOpacity>
                  <Text style={s.actionLabel}>{acct.likes}</Text>
                </View>

                <View style={s.actionItem}>
                  <Text style={s.actionIcon}>💬</Text>
                  <Text style={s.actionLabel}>댓글</Text>
                </View>

                <View style={s.actionItem}>
                  <Text style={s.actionIcon}>➤</Text>
                  <Text style={s.actionLabel}>공유</Text>
                </View>

                <View style={s.actionItem}>
                  <Text style={s.actionIcon}>⋯</Text>
                </View>

                {/* music disc */}
                <View style={s.disc}>
                  <Text style={s.discText}>♪</Text>
                </View>
              </View>

              {/* bottom info */}
              <View style={s.bottomInfo}>
                <Text style={s.username}>@{acct.user}</Text>
                <Text style={s.caption} numberOfLines={2}>{acct.caption}</Text>
                <View style={s.musicRow}>
                  <Text style={s.musicText}>♪ Original Audio</Text>
                </View>
              </View>
            </View>
          );
        })}
      </Animated.View>

      {/* top bar: home button */}
      <SafeAreaView style={s.topBar} pointerEvents="box-none">
        <View style={s.topRow}>
          <TouchableOpacity onPress={() => navigation.navigate('Home')} style={s.homeBtn}>
            <Text style={s.homeBtnIcon}>⌂</Text>
          </TouchableOpacity>
          <Text style={s.topTitle}>릴스</Text>
          <View style={{ width: 44 }} />
        </View>
      </SafeAreaView>

      {/* rest / choice overlay */}
      {(phase === 'rest' || phase === 'choice') && (
        <View style={s.overlay}>
          <View style={s.card}>
            <Text style={s.cardEmoji}>👁️</Text>
            <Text style={s.cardTitle}>잠깐 멈춰요</Text>
            <Text style={s.cardBody}>
              {phase === 'rest' ? '20초 동안 화면에서\n눈을 떼세요.' : '이제 선택하세요.'}
            </Text>
            {phase === 'rest' && (
              <>
                <Text style={s.countdown}>{restSecondsLeft}</Text>
                <View style={s.progressTrack}>
                  <View style={[s.progressFill, { width: `${progressPct}%` }]} />
                </View>
              </>
            )}
            {phase === 'choice' && (
              <View style={s.choiceWrap}>
                <TouchableOpacity style={s.btnMore} onPress={handleMoreVideos}>
                  <Text style={s.btnMoreText}>영상 더 보기</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.btnQuit} onPress={handleQuit}>
                  <Text style={s.btnQuitText}>영상 그만 보기</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      )}

      {phase === 'reentry-msg' && (
        <View style={s.overlay}>
          <View style={s.card}>
            <Text style={s.cardEmoji}>📊</Text>
            <Text style={s.cardTitle}>알고 계셨나요?</Text>
            <Text style={s.cardBody}>
              {`최근 일주일 간 숏폼 영상 시청에\n${reentryCount + 1}번 재진입했습니다.`}
            </Text>
            <Text style={s.cardSub}>잠시 후 영상이 재개됩니다...</Text>
          </View>
        </View>
      )}

      {phase === 'quit-msg' && (
        <View style={s.overlay}>
          <View style={s.card}>
            <Text style={s.cardEmoji}>🎉</Text>
            <Text style={s.cardTitle}>잘 하셨어요!</Text>
            <Text style={s.cardBody}>{'스스로 멈추는 것,\n정말 대단해요.'}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  stack: {
    position: 'absolute', top: 0, left: 0,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * VIDEO_SOURCES.length,
  },
  slide: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, overflow: 'hidden' },

  fadeOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: SCREEN_HEIGHT * 0.45,
    backgroundColor: 'transparent',
    // linear-gradient not native; approximate with multiple shadows
  },

  // ── top bar ──────────────────────────────────────────────────────
  topBar: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
  },
  topRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4,
  },
  homeBtn: {
    width: 44, height: 44, justifyContent: 'center', alignItems: 'center',
  },
  homeBtnIcon: { fontSize: 24, color: '#fff' },
  topTitle: { color: '#fff', fontSize: 17, fontWeight: '700', letterSpacing: -0.3 },

  // ── right sidebar ────────────────────────────────────────────────
  sideBar: {
    position: 'absolute', right: 12, bottom: 80,
    alignItems: 'center', gap: 20,
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#8B5CF6',
    borderWidth: 2, borderColor: '#fff',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  followDot: {
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: '#8B5CF6',
    marginTop: -28, marginLeft: 28,
    borderWidth: 1.5, borderColor: '#fff',
  },
  actionItem: { alignItems: 'center', gap: 4 },
  actionIcon: { fontSize: 26, color: '#fff' },
  likedIcon: { fontSize: 26 },
  actionLabel: { color: '#fff', fontSize: 12, fontWeight: '600' },
  disc: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#333',
    borderWidth: 2, borderColor: '#555',
    justifyContent: 'center', alignItems: 'center',
  },
  discText: { color: '#fff', fontSize: 18 },

  // ── bottom info ──────────────────────────────────────────────────
  bottomInfo: {
    position: 'absolute', bottom: 80, left: 12, right: 80,
  },
  username: { color: '#fff', fontWeight: '700', fontSize: 14, marginBottom: 4 },
  caption: { color: '#fff', fontSize: 13, lineHeight: 18, marginBottom: 6 },
  musicRow: { flexDirection: 'row', alignItems: 'center' },
  musicText: { color: '#fff', fontSize: 12, opacity: 0.85 },

  // ── overlay / card ───────────────────────────────────────────────
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center', alignItems: 'center',
    zIndex: 20, paddingHorizontal: 24,
  },
  card: {
    width: '100%', backgroundColor: '#fff',
    borderRadius: 20, padding: 28, alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25, shadowRadius: 20, elevation: 12,
  },
  cardEmoji: { fontSize: 44, marginBottom: 12 },
  cardTitle: { color: '#111', fontSize: 22, fontWeight: '800', marginBottom: 10 },
  cardBody: {
    color: '#444', fontSize: 15, lineHeight: 24,
    textAlign: 'center', marginBottom: 20,
  },
  cardSub: { color: '#aaa', fontSize: 13, marginTop: 6 },
  countdown: { color: '#8B5CF6', fontSize: 52, fontWeight: '800', marginBottom: 16 },
  progressTrack: {
    width: '100%', height: 5, backgroundColor: '#eee',
    borderRadius: 3, overflow: 'hidden',
  },
  progressFill: { height: 5, backgroundColor: '#8B5CF6', borderRadius: 3 },
  choiceWrap: { width: '100%', gap: 10 },
  btnMore: {
    backgroundColor: '#8B5CF6', borderRadius: 10,
    paddingVertical: 14, alignItems: 'center',
  },
  btnMoreText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  btnQuit: {
    backgroundColor: '#f5f0ff', borderRadius: 10,
    paddingVertical: 14, alignItems: 'center',
  },
  btnQuitText: { color: '#8B5CF6', fontSize: 15, fontWeight: '700' },
});
