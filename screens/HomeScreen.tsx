import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  SafeAreaView, StatusBar,
} from 'react-native';

type Props = { navigation: any; reentryCount: number };

export default function HomeScreen({ navigation, reentryCount }: Props) {
  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View style={s.header}>
        <Text style={s.headerTitle}>Reels</Text>
      </View>

      <View style={s.body}>
        <View style={s.iconCircle}>
          <Text style={s.iconText}>▶</Text>
        </View>
        <Text style={s.title}>숏폼 영상</Text>
        <Text style={s.subtitle}>지금 바로 시청해보세요</Text>

        {reentryCount > 0 && (
          <View style={s.badge}>
            <Text style={s.badgeText}>이번 세션 재진입 {reentryCount}회</Text>
          </View>
        )}

        <TouchableOpacity
          style={s.btn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('VideoPlayer')}
        >
          <Text style={s.btnText}>영상 시청하기</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#000', letterSpacing: -0.3 },
  body: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  iconCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#f0ebff',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 20,
  },
  iconText: { fontSize: 32, color: '#8B5CF6' },
  title: { fontSize: 26, fontWeight: '700', color: '#111', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#8e8e8e', marginBottom: 32 },
  badge: {
    backgroundColor: '#f5f0ff', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 6, marginBottom: 24,
  },
  badgeText: { color: '#8B5CF6', fontSize: 13, fontWeight: '500' },
  btn: {
    backgroundColor: '#8B5CF6', paddingHorizontal: 48,
    paddingVertical: 14, borderRadius: 8, width: '100%', alignItems: 'center',
  },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
