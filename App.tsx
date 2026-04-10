// ================================================================
//  禁止蕉绿 (Ban The Anxiety) — App.tsx
//  React Native (Expo) + TypeScript 完整移动端框架
//  依赖安装：npx expo install react-native-calendars
//           npx expo install @react-navigation/bottom-tabs
//           npx expo install @react-navigation/native
//           npx expo install react-native-screens react-native-safe-area-context
//           npx expo install @expo/vector-icons
// ================================================================

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  Animated, Easing, Dimensions, TextInput,
  Switch, ScrollView, FlatList, Modal,
  TouchableWithoutFeedback, Platform, KeyboardAvoidingView
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { Calendar, DateData } from 'react-native-calendars';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ======================== 常量与工具 ========================

const SKY_TOP = '#5EA8D4';
const SKY_BOTTOM = '#A8D8EA';
const GRASS_COLOR = '#5DBB63';
const W = Dimensions.get('window').width;
const H = Dimensions.get('window').height;
const IS_IOS = Platform.OS === 'ios';

function fmtDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}
function todayStr(): string { return fmtDate(new Date()); }
function daysInMonth(y: number, m: number): number {
  return new Date(y, m + 1, 0).getDate();
}
function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}
function currentMonthKey(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`;
}
function randId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
function randNick(): string {
  const tags = ['香蕉侠', '蕉绿斗士', '淡定猴', '开心果', '佛系蕉', '乐天派', '小太阳', '暖风蕉'];
  return tags[Math.floor(Math.random() * tags.length)] + '#' + String(Math.floor(Math.random() * 9000) + 1000);
}

// ======================== 类型定义 ========================

interface User {
  userId: string;
  nickname: string;
  avatar: string;
}
interface DailyLog {
  date: string;
  type: 'anxious' | 'calm';
  reason?: string;
  isPublic: boolean;
  bananaColor: 'green' | 'yellow';
}
interface Comment {
  commentId: string;
  targetLogId: string;
  fromUser: User;
  content: string;
  timestamp: number;
}

// ======================== 存储 ========================

const K_LOGS = '@bananx_logs';
const K_USER = '@bananx_user';
const K_COMMENTS = '@bananx_comments';
const K_PRIVACY = '@bananx_privacy';

async function loadLogs(): Promise<DailyLog[]> {
  try { const s = await AsyncStorage.getItem(K_LOGS); return s ? JSON.parse(s) : []; }
  catch { return []; }
}
async function saveLogs(l: DailyLog[]): Promise<void> {
  await AsyncStorage.setItem(K_LOGS, JSON.stringify(l));
}
async function loadUser(): Promise<User> {
  try {
    const s = await AsyncStorage.getItem(K_USER);
    if (s) return JSON.parse(s);
    const u: User = { userId: randId(), nickname: randNick(), avatar: '🐵' };
    await AsyncStorage.setItem(K_USER, JSON.stringify(u));
    return u;
  } catch { const u: User = { userId: randId(), nickname: randNick(), avatar: '🐵' }; return u; }
}
async function saveUser(u: User): Promise<void> {
  await AsyncStorage.setItem(K_USER, JSON.stringify(u));
}
async function loadComments(): Promise<Comment[]> {
  try { const s = await AsyncStorage.getItem(K_COMMENTS); return s ? JSON.parse(s) : []; }
  catch { return []; }
}
async function saveComments(c: Comment[]): Promise<void> {
  await AsyncStorage.setItem(K_COMMENTS, JSON.stringify(c));
}
async function loadPrivacyDefault(): Promise<boolean> {
  try { const s = await AsyncStorage.getItem(K_PRIVACY); return s === null ? true : s === 'true'; }
  catch { return true; }
}
async function savePrivacyDefault(v: boolean): Promise<void> {
  await AsyncStorage.setItem(K_PRIVACY, String(v));
}

// 生成模拟社交数据
function generateMockSocialData(): { users: User[]; logs: DailyLog[] } {
  const names = ['香蕉侠#1001', '蕉绿斗士#2048', '淡定猴#3344', '开心果#5567', '佛系蕉#7788', '小太阳#9900'];
  const avatars = ['🐒', '🦍', '🐨', '🐼', '🐸', '🦥'];
  const reasons = [
    '工作deadline快到了，还没做完', '社交场合总是不知道说什么',
    '晚上睡不着，脑子里全是事', '和好朋友产生了误会',
    '考试压力好大，怕考不好', '总是拿自己和别人比较，很难受',
    '搬家后不太适应新环境', '经济压力让人喘不过气',
    '感觉身体出了点小问题很担心', '被领导批评了心情低落',
  ];
  const users: User[] = names.map((n, i) => ({ userId: `mock_${i}`, nickname: n, avatar: avatars[i] }));
  const logs: DailyLog[] = [];
  const now = new Date();
  for (let d = 1; d <= Math.min(now.getDate(), 15); d++) {
    const date = fmtDate(new Date(now.getFullYear(), now.getMonth(), d));
    if (Math.random() > 0.4) {
      const u = users[Math.floor(Math.random() * users.length)];
      logs.push({
        date, type: 'anxious',
        reason: reasons[Math.floor(Math.random() * reasons.length)],
        isPublic: Math.random() > 0.25,
        bananaColor: 'green',
        _mockUser: u,
      } as any);
    }
  }
  return { users, logs };
}

const MOCK = generateMockSocialData();

// ======================== 香蕉树组件 ========================

interface BananaItem {
  date: string;
  day: number;
  color: 'green' | 'yellow';
  type: 'anxious' | 'calm';
  reason?: string;
  isPublic: boolean;
  animVal: Animated.Value;
}

function BananaTree({
  logs, monthKey, onSelectBanana
}: {
  logs: DailyLog[];
  monthKey: string;
  onSelectBanana: (log: DailyLog) => void;
}) {
  const maxDays = (() => {
    const [y, m] = monthKey.split('-').map(Number);
    return daysInMonth(y, m - 1);
  })();

  const monthLogs = logs.filter(l => l.date.startsWith(monthKey));
  const bananas: BananaItem[] = monthLogs.map(l => ({
    date: l.date,
    day: new Date(l.date).getDate(),
    color: l.bananaColor,
    type: l.type,
    reason: l.reason,
    isPublic: l.isPublic,
    animVal: new Animated.Value(0),
  }));

  // 入场动画
  useEffect(() => {
    const timers = bananas.map((b, i) =>
      setTimeout(() => {
        Animated.spring(b.animVal, {
          toValue: 1, useNativeDriver: true,
          friction: 4, tension: 60,
        }).start();
      }, i * 80)
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthKey]);

  const positions = bananas.map((b, i) => {
    const total = maxDays;
    const idx = b.day - 1;
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const maxRow = Math.ceil(total / 4) - 1;

    const cx = W * 0.5 + (col - 1.5) * 52;
    const baseY = H * 0.22;
    const span = H * 0.30;
    const rowT = maxRow > 0 ? row / maxRow : 0;
    const cy = baseY + span * rowT + Math.sin(col * 1.3 + row * 0.7) * 12;

    const angle = (col - 1.5) * 22 + Math.sin(row * 0.8) * 8;
    return { ...b, cx, cy, angle, idx: i };
  });

  return (
    <View style={styles.treeContainer} pointerEvents="box-none">
      {/* 树干 */}
      <View style={[styles.trunk, { left: W / 2 - 14 }]} />
      {/* 树叶 */}
      <View style={[styles.leaf, { top: H * 0.05, left: W * 0.25, transform: [{ rotate: '-25deg' }] }]} />
      <View style={[styles.leaf, { top: H * 0.03, left: W * 0.48, transform: [{ rotate: '10deg' }] }]} />
      <View style={[styles.leaf, { top: H * 0.06, right: W * 0.2, transform: [{ rotate: '30deg' }] }]} />
      <View style={[styles.leafSmall, { top: H * 0.09, left: W * 0.15, transform: [{ rotate: '-40deg' }] }]} />
      <View style={[styles.leafSmall, { top: H * 0.08, right: W * 0.15, transform: [{ rotate: '35deg' }] }]} />

      {/* 香蕉 */}
      {positions.map((p) => (
        <Animated.View
          key={p.date}
          style={[
            styles.bananaWrap,
            { left: p.cx - 22, top: p.cy - 16, transform: [{ rotate: `${p.angle}deg` }] },
            { opacity: p.animVal, scale: p.animVal },
          ]}
        >
          <TouchableOpacity activeOpacity={0.8} onPress={() => onSelectBanana({
            date: p.date, type: p.type, reason: p.reason, isPublic: p.isPublic, bananaColor: p.color,
          })}>
            <View style={[
              styles.bananaBody,
              p.color === 'green' ? styles.bananaGreen : styles.bananaYellow,
            ]}>
              <View style={[
                styles.bananaHighlight,
                p.color === 'green' ? styles.highlightGreen : styles.highlightYellow,
              ]} />
              <Text style={styles.bananaDayText}>{p.day}</Text>
            </View>
            <View style={[
              styles.bananaStem,
              p.color === 'green' ? styles.stemGreen : styles.stemYellow,
            ]} />
          </TouchableOpacity>
        </Animated.View>
      ))}
    </View>
  );
}

// ======================== 焦虑原因抽屉 ========================

function AnxietyDrawer({
  visible, onClose, onConfirm, defaultPublic
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: (reason: string, isPublic: boolean) => void;
  defaultPublic: boolean;
}) {
  const [text, setText] = useState('');
  const [isPublic, setIsPublic] = useState(defaultPublic);
  const slideY = useRef(new Animated.Value(600)).current;
  const backdrop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setText('');
      setIsPublic(defaultPublic);
      Animated.parallel([
        Animated.spring(slideY, { toValue: 0, useNativeDriver: true, friction: 9, tension: 80 }),
        Animated.timing(backdrop, { toValue: 1, duration: 250, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideY, { toValue: 600, duration: 200, useNativeDriver: true }),
        Animated.timing(backdrop, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, defaultPublic]);

  const handleConfirm = () => {
    onConfirm(text.trim(), isPublic);
  };

  return (
    <View style={[styles.drawerOuter, { display: visible ? 'flex' : 'none' }]} pointerEvents={visible ? 'auto' : 'none'}>
      <Animated.View style={[styles.drawerBackdrop, { opacity: backdrop }]}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={{ flex: 1 }} />
        </TouchableWithoutFeedback>
      </Animated.View>
      <Animated.View style={[styles.drawerSheet, { transform: [{ translateY: slideY }] }]}>
        <View style={styles.drawerHandle} />
        <Text style={styles.drawerTitle}>今天因为什么蕉绿了？</Text>
        <Text style={styles.drawerHint}>选填，也可以直接跳过</Text>
        <View style={styles.drawerInputWrap}>
          <TextInput
            style={styles.drawerInput}
            multiline
            maxLength={200}
            placeholder="写下你的焦虑..."
            placeholderTextColor="#aaa"
            value={text}
            onChangeText={setText}
            autoFocus={visible}
          />
        </View>
        <View style={styles.drawerSwitchRow}>
          <Text style={styles.drawerSwitchLabel}>公开这条焦虑</Text>
          <Switch
            trackColor={{ false: '#ccc', true: '#5DBB63' }}
            thumbColor="#fff"
            value={isPublic}
            onValueChange={setIsPublic}
          />
        </View>
        <Text style={styles.drawerSwitchHint}>
          {isPublic ? '其他用户可在"蕉个朋友"中看到' : '仅自己可见，他人无法查看'}
        </Text>
        <TouchableOpacity style={styles.drawerBtn} onPress={handleConfirm} activeOpacity={0.8}>
          <Text style={styles.drawerBtnText}>记录并关闭</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// ======================== 香蕉详情弹窗 ========================

function BananaDetailModal({
  visible, log, onClose
}: {
  visible: boolean;
  log: DailyLog | null;
  onClose: () => void;
}) {
  if (!log) return null;
  const d = new Date(log.date);
  const dateStr = `${d.getMonth() + 1}月${d.getDate()}日`;
  const isAnxious = log.type === 'anxious';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modalCard}>
              <View style={[styles.modalBananaIcon, isAnxious ? styles.modalBananaGreen : styles.modalBananaYellow]}>
                <Text style={styles.modalBananaEmoji}>🍌</Text>
              </View>
              <Text style={styles.modalDate}>{dateStr}</Text>
              <Text style={[styles.modalStatus, isAnxious ? { color: '#2D8B3E' } : { color: '#D4A017' }]}>
                {isAnxious ? '😟 焦虑' : '😊 不焦虑'}
              </Text>
              {isAnxious && (
                <View style={styles.modalReasonWrap}>
                  {log.isPublic && log.reason ? (
                    <Text style={styles.modalReasonText}>{log.reason}</Text>
                  ) : log.isPublic && !log.reason ? (
                    <Text style={styles.modalReasonEmpty}>未填写原因</Text>
                  ) : (
                    <Text style={styles.modalReasonPrivate}>🔒 仅自己可见</Text>
                  )}
                </View>
              )}
              <TouchableOpacity style={styles.modalCloseBtn} onPress={onClose}>
                <Text style={styles.modalCloseText}>关闭</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

// ======================== 主页 ========================

function HomeScreen() {
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedBanana, setSelectedBanana] = useState<DailyLog | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [defaultPublic, setDefaultPublic] = useState(true);
  const [newBananaKey, setNewBananaKey] = useState(0);

  const mk = currentMonthKey();
  const today = todayStr();
  const todayLog = logs.find(l => l.date === today);
  const hasCheckedToday = !!todayLog;

  useEffect(() => {
    (async () => {
      const [l, u, p] = await Promise.all([loadLogs(), loadUser(), loadPrivacyDefault()]);
      setLogs(l);
      setUser(u);
      setDefaultPublic(p);
    })();
  }, []);

  // 月重置：清理非当月数据
  useEffect(() => {
    const cur = currentMonthKey();
    setLogs(prev => prev.filter(l => l.date.startsWith(cur)));
  }, []);

  const handleAnxious = () => {
    setDrawerVisible(true);
  };

  const handleCalm = async () => {
    const log: DailyLog = { date: today, type: 'calm', isPublic: true, bananaColor: 'yellow' };
    const updated = [...logs.filter(l => !l.date.startsWith(mk)), log];
    await saveLogs(updated);
    setLogs(updated);
    setNewBananaKey(k => k + 1);
  };

  const handleDrawerConfirm = async (reason: string, isPublic: boolean) => {
    setDrawerVisible(false);
    const log: DailyLog = { date: today, type: 'anxious', reason, isPublic, bananaColor: 'green' };
    const updated = [...logs.filter(l => !l.date.startsWith(mk)), log];
    await saveLogs(updated);
    setLogs(updated);
    setNewBananaKey(k => k + 1);
  };

  const handleSelectBanana = (log: DailyLog) => {
    setSelectedBanana(log);
    setDetailVisible(true);
  };

  return (
    <View style={styles.homeContainer}>
      {/* 天空渐变 */}
      <View style={styles.sky} />
      {/* 云朵装饰 */}
      <View style={[styles.cloud, { top: H * 0.04, left: W * 0.1 }]} />
      <View style={[styles.cloud, { top: H * 0.08, right: W * 0.05, transform: [{ scaleX: -1 }] }]} />
      <View style={[styles.cloudSmall, { top: H * 0.14, left: W * 0.55 }]} />

      {/* 香蕉树 */}
      <BananaTree key={mk + '_' + newBananaKey} logs={logs} monthKey={mk} onSelectBanana={handleSelectBanana} />

      {/* 草地 */}
      <View style={styles.grass}>
        <View style={[styles.grassWave, { top: -20, left: -20 }]} />
        <View style={[styles.grassWave, { top: -10, right: -30 }]} />
      </View>

      {/* 按钮区域 */}
      <View style={styles.homeBtnArea}>
        {!hasCheckedToday ? (
          <View style={styles.homeBtnRow}>
            <TouchableOpacity style={[styles.homeBtn, styles.anxiousBtn]} onPress={handleAnxious} activeOpacity={0.85}>
              <Text style={styles.homeBtnEmoji}>😟</Text>
              <Text style={[styles.homeBtnLabel, { color: '#1B5E20' }]}>焦虑</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.homeBtn, styles.calmBtn]} onPress={handleCalm} activeOpacity={0.85}>
              <Text style={styles.homeBtnEmoji}>😊</Text>
              <Text style={[styles.homeBtnLabel, { color: '#7A5800' }]}>不焦虑</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.checkedView}>
            <Text style={styles.checkedEmoji}>✅</Text>
            <Text style={styles.checkedText}>今日已记录</Text>
            {todayLog && (
              <Text style={styles.checkedSub}>
                {todayLog.type === 'anxious' ? '🟢 焦虑' : '🟡 不焦虑'}
              </Text>
            )}
          </View>
        )}
      </View>

      {/* 焦虑抽屉 */}
      <AnxietyDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        onConfirm={handleDrawerConfirm}
        defaultPublic={defaultPublic}
      />

      {/* 香蕉详情弹窗 */}
      <BananaDetailModal visible={detailVisible} log={selectedBanana} onClose={() => setDetailVisible(false)} />
    </View>
  );
}

// ======================== 香蕉园页面 ========================

function GardenScreen() {
  const [subTab, setSubTab] = useState<'social' | 'calendar'>('social');
  return (
    <View style={styles.gardenContainer}>
      {/* 子Tab切换 */}
      <View style={styles.gardenTabBar}>
        <TouchableOpacity
          style={[styles.gardenTab, subTab === 'social' && styles.gardenTabActive]}
          onPress={() => setSubTab('social')}
        >
          <Text style={[styles.gardenTabText, subTab === 'social' && styles.gardenTabTextActive]}>
            蕉个朋友
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.gardenTab, subTab === 'calendar' && styles.gardenTabActive]}
          onPress={() => setSubTab('calendar')}
        >
          <Text style={[styles.gardenTabText, subTab === 'calendar' && styles.gardenTabTextActive]}>
            蕉绿日历
          </Text>
        </TouchableOpacity>
        <View style={[styles.gardenTabIndicator, { left: subTab === 'social' ? 0 : W / 2 }]} />
      </View>
      {subTab === 'social' ? <SocialTab /> : <CalendarTab />}
    </View>
  );
}

// ---- 蕉个朋友 ----
function SocialTab() {
  const publicLogs = MOCK.logs.filter(l => l.isPublic && l.reason);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visitUser, setVisitUser] = useState<User | null>(null);
  const [visitLogs, setVisitLogs] = useState<DailyLog[]>([]);
  const [showVisit, setShowVisit] = useState(false);
  const [selectedVisitBanana, setSelectedVisitBanana] = useState<DailyLog | null>(null);
  const [showBananaDetail, setShowBananaDetail] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);

  useEffect(() => { loadComments().then(setComments); }, []);

  const handlePick = (log: DailyLog & { _mockUser?: User }) => {
    if (!log._mockUser) return;
    setVisitUser(log._mockUser);
    // 生成该用户的当月模拟数据
    const now = new Date();
    const mKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const vLogs: DailyLog[] = [];
    for (let d = 1; d <= now.getDate(); d++) {
      const date = fmtDate(new Date(now.getFullYear(), now.getMonth(), d));
      if (Math.random() > 0.35) {
        const isAnx = Math.random() > 0.45;
        vLogs.push({
          date,
          type: isAnx ? 'anxious' : 'calm',
          reason: isAnx ? MOCK.logs[Math.floor(Math.random() * MOCK.logs.length)].reason : undefined,
          isPublic: isAnx ? Math.random() > 0.3 : true,
          bananaColor: isAnx ? 'green' : 'yellow',
        });
      }
    }
    setVisitLogs(vLogs);
    setShowVisit(true);
  };

  const handleVisitBanana = (log: DailyLog) => {
    if (log.type === 'anxious') {
      setSelectedVisitBanana(log);
      setShowBananaDetail(true);
    }
  };

  const handleSendComment = async () => {
    if (!commentText.trim() || !selectedVisitBanana) return;
    const user = await loadUser();
    const c: Comment = {
      commentId: randId(),
      targetLogId: selectedVisitBanana.date,
      fromUser: user,
      content: commentText.trim(),
      timestamp: Date.now(),
    };
    const updated = [...comments, c];
    await saveComments(updated);
    setComments(updated);
    setCommentText('');
  };

  const targetComments = selectedVisitBanana
    ? comments.filter(c => c.targetLogId === selectedVisitBanana.date)
    : [];

  return (
    <View style={styles.socialContainer}>
      <FlatList
        data={publicLogs}
        keyExtractor={(item) => item.date + (item as any)._mockUser?.userId}
        contentContainerStyle={styles.socialList}
        renderItem={({ item }) => {
          const u = (item as any)._mockUser as User;
          const expanded = expandedId === item.date + u.userId;
          return (
            <View style={styles.socialCard}>
              <View style={styles.socialCardHeader}>
                <Text style={styles.socialAvatar}>{u.avatar}</Text>
                <View style={styles.socialCardMeta}>
                  <Text style={styles.socialNickname}>{u.nickname}</Text>
                  <Text style={styles.socialDate}>
                    {new Date(item.date).getMonth() + 1}月{new Date(item.date).getDate()}日
                  </Text>
                </View>
                <TouchableOpacity style={styles.pickBtn} onPress={() => handlePick(item as any)} activeOpacity={0.7}>
                  <Text style={styles.pickBtnText}>🖐️ 摘香蕉</Text>
                </TouchableOpacity>
              </View>
              <Text
                style={styles.socialReason}
                numberOfLines={expanded ? undefined : 3}
                onPress={() => setExpandedId(expanded ? null : item.date + u.userId)}
              >
                {item.reason}
              </Text>
              {!expanded && item.reason && item.reason.length > 40 && (
                <Text style={styles.socialExpand}>展开</Text>
              )}
              <View style={styles.socialCardFooter}>
                <Text style={styles.socialGreenTag}>🟢 焦虑</Text>
                <Text style={styles.socialCommentCount}>
                  💬 {comments.filter(c => c.targetLogId === item.date).length}
                </Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.socialEmpty}>
            <Text style={styles.socialEmptyText}>暂无公开焦虑，大家都很淡定 🍃</Text>
          </View>
        }
      />

      {/* 访问用户视图 */}
      <Modal visible={showVisit} animationType="slide" onRequestClose={() => setShowVisit(false)}>
        <View style={styles.visitContainer}>
          <SafeAreaView style={{ flex: 1 }}>
            <View style={styles.visitHeader}>
              <TouchableOpacity onPress={() => setShowVisit(false)}>
                <Ionicons name="arrow-back" size={24} color="#333" />
              </TouchableOpacity>
              <Text style={styles.visitTitle}>{visitUser?.nickname} 的香蕉树</Text>
              <View style={{ width: 24 }} />
            </View>
            <View style={[styles.visitSky]}>
              <View style={[styles.cloud, { top: 20, left: W * 0.15 }]} />
            </View>
            <BananaTree logs={visitLogs} monthKey={currentMonthKey()} onSelectBanana={handleVisitBanana} />
            <View style={styles.visitGrass} />
            <View style={styles.visitHint}>
              <Text style={styles.visitHintText}>点击绿色香蕉查看焦虑详情</Text>
            </View>
          </SafeAreaView>
        </View>

        {/* 访问香蕉详情 */}
        <Modal visible={showBananaDetail} transparent animationType="fade">
          <TouchableWithoutFeedback onPress={() => setShowBananaDetail(false)}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback>
                <KeyboardAvoidingView behavior={IS_IOS ? 'padding' : undefined} style={styles.visitDetailCard}>
                  {selectedVisitBanana && (
                    <>
                      <Text style={styles.visitDetailDate}>
                        {new Date(selectedVisitBanana.date).getMonth() + 1}月{new Date(selectedVisitBanana.date).getDate()}日 · 焦虑
                      </Text>
                      {selectedVisitBanana.isPublic && selectedVisitBanana.reason ? (
                        <Text style={styles.visitDetailReason}>{selectedVisitBanana.reason}</Text>
                      ) : (
                        <Text style={styles.visitDetailHidden}>对方把这根香蕉藏起来啦 🍃</Text>
                      )}
                      <View style={styles.visitCommentSection}>
                        <Text style={styles.visitCommentTitle}>评论 ({targetComments.length})</Text>
                        {targetComments.length === 0 && (
                          <Text style={styles.visitCommentEmpty}>暂无评论</Text>
                        )}
                        {targetComments.map(c => (
                          <View key={c.commentId} style={styles.visitCommentItem}>
                            <Text style={styles.visitCommentUser}>{c.fromUser.nickname}</Text>
                            <Text style={styles.visitCommentText}>{c.content}</Text>
                          </View>
                        ))}
                        {selectedVisitBanana.isPublic && (
                          <View style={styles.visitCommentInputRow}>
                            <TextInput
                              style={styles.visitCommentInput}
                              placeholder="写一句安慰... (50字)"
                              maxLength={50}
                              value={commentText}
                              onChangeText={setCommentText}
                            />
                            <TouchableOpacity onPress={handleSendComment} style={styles.visitCommentSend}>
                              <Ionicons name="send" size={18} color="#5DBB63" />
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                      <TouchableOpacity onPress={() => setShowBananaDetail(false)} style={styles.modalCloseBtn}>
                        <Text style={styles.modalCloseText}>关闭</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </KeyboardAvoidingView>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      </Modal>
    </View>
  );
}

// ---- 蕉绿日历 ----
function CalendarTab() {
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [selectedDate, setSelectedDate] = useState<DailyLog | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);

  useEffect(() => { loadLogs().then(setLogs); }, []);

  const getMarkedDates = useCallback(() => {
    const marked: Record<string, any> = {};
    logs.forEach(l => {
      marked[l.date] = {
        customStyles: {
          container: {
            backgroundColor: l.type === 'anxious' ? 'rgba(45,139,62,0.15)' : 'rgba(212,160,23,0.15)',
            borderRadius: 8,
          },
          text: {
            color: '#333',
            fontWeight: '600',
          },
        },
      };
    });
    return marked;
  }, [logs]);

  const handleDayPress = (day: DateData) => {
    const log = logs.find(l => l.date === day.dateString);
    if (log) {
      setSelectedDate(log);
      setDetailVisible(true);
    }
  };

  const renderDay = (day: any) => {
    if (!day || day.dateString === undefined) return <View />;
    const log = logs.find(l => l.date === day.dateString);
    return (
      <TouchableOpacity
        style={styles.calDayWrap}
        onPress={() => log && handleDayPress({ dateString: day.dateString, day: day.day, month: day.month, year: day.year, timestamp: day.timestamp })}
      >
        <Text style={styles.calDayText}>{day.day}</Text>
        {log && (
          <View style={[styles.calDot, log.type === 'anxious' ? styles.calDotGreen : styles.calDotYellow]} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.calContainer}>
      <Calendar
        markingType={'custom'}
        renderDay={renderDay}
        onDayPress={handleDayPress}
        theme={{
          backgroundColor: '#FAFFF5',
          calendarBackground: '#FAFFF5',
          textSectionTitleColor: '#666',
          selectedDayBackgroundColor: '#5DBB63',
          selectedDayTextColor: '#fff',
          todayTextColor: '#5DBB63',
          dayTextColor: '#333',
          textDisabledColor: '#ccc',
          monthTextColor: '#333',
          arrowColor: '#5DBB63',
        }}
      />
      <View style={styles.calLegend}>
        <View style={styles.calLegendRow}>
          <View style={[styles.calLegendDot, { backgroundColor: '#2D8B3E' }]} />
          <Text style={styles.calLegendText}>焦虑</Text>
        </View>
        <View style={styles.calLegendRow}>
          <View style={[styles.calLegendDot, { backgroundColor: '#D4A017' }]} />
          <Text style={styles.calLegendText}>不焦虑</Text>
        </View>
        <View style={styles.calLegendRow}>
          <View style={[styles.calLegendDot, { backgroundColor: '#ddd' }]} />
          <Text style={styles.calLegendText}>未记录</Text>
        </View>
      </View>

      <BananaDetailModal visible={detailVisible} log={selectedDate} onClose={() => setDetailVisible(false)} />
    </View>
  );
}

// ======================== 我的页面 ========================

function ProfileScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [defaultPublic, setDefaultPublic] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [showAbout, setShowAbout] = useState(false);

  useEffect(() => {
    (async () => {
      const [u, l, c, p] = await Promise.all([loadUser(), loadLogs(), loadComments(), loadPrivacyDefault()]);
      setUser(u);
      setEditName(u.nickname);
      setLogs(l);
      setComments(c);
      setDefaultPublic(p);
    })();
  }, []);

  const mk = currentMonthKey();
  const monthLogs = logs.filter(l => l.date.startsWith(mk));
  const greenCount = monthLogs.filter(l => l.type === 'anxious').length;
  const yellowCount = monthLogs.filter(l => l.type === 'calm').length;
  const totalComments = comments.length;

  const handleSaveName = async () => {
    if (!user || !editName.trim()) return;
    const updated = { ...user, nickname: editName.trim() };
    await saveUser(updated);
    setUser(updated);
    setEditing(false);
  };

  const handleTogglePrivacy = async (v: boolean) => {
    setDefaultPublic(v);
    await savePrivacyDefault(v);
  };

  const handleClearCache = async () => {
    await AsyncStorage.clear();
    const u = await loadUser();
    setUser(u);
    setEditName(u.nickname);
    setLogs([]);
    setComments([]);
  };

  return (
    <ScrollView style={styles.profileContainer} contentContainerStyle={styles.profileContent}>
      {/* 头像区 */}
      <View style={styles.profileAvatarSection}>
        <View style={styles.profileAvatar}>
          <Text style={styles.profileAvatarEmoji}>{user?.avatar || '🐵'}</Text>
        </View>
        {editing ? (
          <View style={styles.editRow}>
            <TextInput style={styles.editInput} value={editName} onChangeText={setEditName} maxLength={20} autoFocus />
            <TouchableOpacity onPress={handleSaveName} style={styles.editSaveBtn}>
              <Text style={styles.editSaveText}>保存</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setEditing(false); setEditName(user?.nickname || ''); }}>
              <Text style={styles.editCancelText}>取消</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setEditing(true)} style={styles.nameRow}>
            <Text style={styles.profileNickname}>{user?.nickname || '加载中...'}</Text>
            <Ionicons name="pencil" size={16} color="#888" />
          </TouchableOpacity>
        )}
      </View>

      {/* 统计卡片 */}
      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { borderLeftColor: '#2D8B3E' }]}>
          <Text style={styles.statNumber}>{greenCount}</Text>
          <Text style={styles.statLabel}>本月焦虑</Text>
          <Text style={styles.statIcon}>🟢</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#D4A017' }]}>
          <Text style={styles.statNumber}>{yellowCount}</Text>
          <Text style={styles.statLabel}>本月不焦虑</Text>
          <Text style={styles.statIcon}>🟡</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#5EA8D4' }]}>
          <Text style={styles.statNumber}>{totalComments}</Text>
          <Text style={styles.statLabel}>累计评论</Text>
          <Text style={styles.statIcon}>💬</Text>
        </View>
      </View>

      {/* 设置项 */}
      <View style={styles.settingsSection}>
        <Text style={styles.settingsTitle}>设置</Text>

        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>默认公开焦虑</Text>
          <Switch
            trackColor={{ false: '#ccc', true: '#5DBB63' }}
            thumbColor="#fff"
            value={defaultPublic}
            onValueChange={handleTogglePrivacy}
          />
        </View>

        <TouchableOpacity style={styles.settingItem} onPress={handleClearCache}>
          <Text style={styles.settingLabel}>清除缓存</Text>
          <Ionicons name="trash-outline" size={20} color="#999" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem} onPress={() => setShowAbout(true)}>
          <Text style={styles.settingLabel}>关于应用</Text>
          <Ionicons name="information-circle-outline" size={20} color="#999" />
        </TouchableOpacity>
      </View>

      {/* 关于弹窗 */}
      <Modal visible={showAbout} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setShowAbout(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.aboutCard}>
                <Text style={styles.aboutTitle}>🍌 禁止蕉绿</Text>
                <Text style={styles.aboutVersion}>版本 1.0.0</Text>
                <Text style={styles.aboutDesc}>
                  基于谐音梗"禁止焦虑"打造的轻社交情绪记录应用。{'\n'}
                  每日打卡记录情绪状态，在虚拟香蕉树上结出对应颜色的香蕉。{'\n'}
                  绿色代表焦虑，黄色代表不焦虑。{'\n'}
                  也可以在"蕉个朋友"中匿名浏览他人的焦虑，给予温暖和安慰。
                </Text>
                <Text style={styles.aboutFooter}>Made with 💛 for everyone</Text>
                <TouchableOpacity onPress={() => setShowAbout(false)} style={styles.modalCloseBtn}>
                  <Text style={styles.modalCloseText}>关闭</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </ScrollView>
  );
}

// ======================== 导航配置 ========================

type TabParamList = {
  Home: undefined;
  Garden: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: '#5DBB63',
        tabBarInactiveTintColor: '#999',
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ color, size }) => {
          if (route.name === 'Home') {
            return <MaterialCommunityIcons name="fruit-watermelon" size={size} color={color} />;
          } else if (route.name === 'Garden') {
            return <MaterialCommunityIcons name="tree" size={size} color={color} />;
          } else {
            return <Ionicons name="person" size={size} color={color} />;
          }
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: '主页' }} />
      <Tab.Screen name="Garden" component={GardenScreen} options={{ tabBarLabel: '香蕉园' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: '我的' }} />
    </Tab.Navigator>
  );
}

// ======================== 入口 ========================

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <TabNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

// ======================== 样式 ========================

const styles = StyleSheet.create({
  // ---- 通用 ----
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center', alignItems: 'center',
  },
  modalCard: {
    width: W * 0.8, backgroundColor: '#fff', borderRadius: 20,
    padding: 28, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 12, elevation: 10,
  },
  modalBananaIcon: {
    width: 64, height: 64, borderRadius: 32,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  modalBananaGreen: { backgroundColor: 'rgba(45,139,62,0.15)' },
  modalBananaYellow: { backgroundColor: 'rgba(212,160,23,0.15)' },
  modalBananaEmoji: { fontSize: 30 },
  modalDate: { fontSize: 20, fontWeight: '700', color: '#333', marginBottom: 4 },
  modalStatus: { fontSize: 16, fontWeight: '600', marginBottom: 16 },
  modalReasonWrap: {
    width: '100%', backgroundColor: '#F5F8F0', borderRadius: 12,
    padding: 14, marginBottom: 20, alignItems: 'center',
  },
  modalReasonText: { fontSize: 15, color: '#444', lineHeight: 22, textAlign: 'center' },
  modalReasonEmpty: { fontSize: 14, color: '#aaa' },
  modalReasonPrivate: { fontSize: 14, color: '#999' },
  modalCloseBtn: {
    backgroundColor: '#5DBB63', borderRadius: 20,
    paddingHorizontal: 40, paddingVertical: 10,
  },
  modalCloseText: { color: '#fff', fontSize: 15, fontWeight: '600' },

  // ---- 底部Tab ----
  tabBar: {
    height: 60, backgroundColor: '#fff',
    borderTopWidth: 1, borderTopColor: '#eee',
    paddingBottom: 6,
  },
  tabLabel: { fontSize: 12, fontWeight: '600' },

  // ---- 主页 ----
  homeContainer: { flex: 1, position: 'relative' },
  sky: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: H * 0.62,
    backgroundColor: `linear-gradient(180deg, ${SKY_TOP} 0%, ${SKY_BOTTOM} 100%)`,
  },
  cloud: {
    position: 'absolute', width: 80, height: 36,
    backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 18,
  },
  cloudSmall: {
    position: 'absolute', width: 50, height: 24,
    backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 12,
  },
  grass: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: H * 0.40,
    backgroundColor: GRASS_COLOR,
    borderTopLeftRadius: 30, borderTopRightRadius: 30,
  },
  grassWave: {
    position: 'absolute', width: 120, height: 40,
    backgroundColor: '#4DAF56', borderRadius: 60,
  },
  treeContainer: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
  },
  trunk: {
    position: 'absolute', width: 28,
    top: H * 0.17, bottom: H * 0.40,
    backgroundColor: '#8B6914', borderRadius: 6,
    shadowColor: '#000', shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 3,
  },
  leaf: {
    position: 'absolute', width: 90, height: 45,
    backgroundColor: '#3DA344', borderRadius: 45,
  },
  leafSmall: {
    position: 'absolute', width: 60, height: 30,
    backgroundColor: '#4DAF56', borderRadius: 30,
  },

  // ---- 香蕉 ----
  bananaWrap: {
    position: 'absolute', width: 44, height: 40,
    alignItems: 'center', justifyContent: 'center',
  },
  bananaBody: {
    width: 38, height: 26, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 1, height: 2 },
    shadowOpacity: 0.15, shadowRadius: 3, elevation: 4,
    position: 'relative', overflow: 'hidden',
  },
  bananaGreen: { backgroundColor: '#3EAF47' },
  bananaYellow: { backgroundColor: '#F5C518' },
  bananaHighlight: {
    position: 'absolute', top: 2, left: 4,
    width: 18, height: 8, borderRadius: 6,
  },
  highlightGreen: { backgroundColor: 'rgba(255,255,255,0.25)' },
  highlightYellow: { backgroundColor: 'rgba(255,255,255,0.35)' },
  bananaDayText: {
    fontSize: 12, fontWeight: '800', color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  bananaStem: {
    width: 8, height: 5, borderRadius: 3,
    position: 'absolute', top: -3,
  },
  stemGreen: { backgroundColor: '#2D8B3E' },
  stemYellow: { backgroundColor: '#C8A415' },

  // ---- 主页按钮区 ----
  homeBtnArea: {
    position: 'absolute', bottom: H * 0.08, left: 0, right: 0,
    alignItems: 'center',
  },
  homeBtnRow: { flexDirection: 'row', gap: 24 },
  homeBtn: {
    width: 130, height: 120, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 8, elevation: 6,
  },
  anxiousBtn: { backgroundColor: 'rgba(255,255,255,0.92)' },
  calmBtn: { backgroundColor: 'rgba(255,255,255,0.92)' },
  homeBtnEmoji: { fontSize: 36, marginBottom: 6 },
  homeBtnLabel: { fontSize: 17, fontWeight: '700' },
  checkedView: { alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 20, paddingHorizontal: 32, paddingVertical: 18 },
  checkedEmoji: { fontSize: 32, marginBottom: 4 },
  checkedText: { fontSize: 18, fontWeight: '700', color: '#333' },
  checkedSub: { fontSize: 14, color: '#666', marginTop: 2 },

  // ---- 焦虑抽屉 ----
  drawerOuter: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 100,
  },
  drawerBackdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  drawerSheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 24, paddingTop: 12, paddingBottom: 34,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15, shadowRadius: 12, elevation: 20,
  },
  drawerHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: '#ddd', alignSelf: 'center', marginBottom: 16,
  },
  drawerTitle: { fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 4 },
  drawerHint: { fontSize: 13, color: '#999', marginBottom: 16 },
  drawerInputWrap: {
    borderWidth: 1.5, borderColor: '#E0E0E0', borderRadius: 14,
    padding: 12, marginBottom: 16, minHeight: 90,
  },
  drawerInput: {
    fontSize: 15, color: '#333', textAlignVertical: 'top',
    minHeight: 60,
  },
  drawerSwitchRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 4,
  },
  drawerSwitchLabel: { fontSize: 15, color: '#444', fontWeight: '500' },
  drawerSwitchHint: { fontSize: 12, color: '#aaa', marginBottom: 20 },
  drawerBtn: {
    backgroundColor: '#3EAF47', borderRadius: 14,
    paddingVertical: 14, alignItems: 'center',
  },
  drawerBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  // ---- 香蕉园 ----
  gardenContainer: { flex: 1, backgroundColor: '#FAFFF5' },
  gardenTabBar: {
    flexDirection: 'row', height: 48, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#eee',
    position: 'relative',
  },
  gardenTab: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
  gardenTabActive: {},
  gardenTabText: { fontSize: 15, color: '#999', fontWeight: '600' },
  gardenTabTextActive: { color: '#3EAF47' },
  gardenTabIndicator: {
    position: 'absolute', bottom: 0, width: W / 2, height: 3,
    backgroundColor: '#3EAF47', borderRadius: 2,
    transitionProperty: 'left',
  },

  // ---- 蕉个朋友 ----
  socialContainer: { flex: 1, backgroundColor: '#FAFFF5' },
  socialList: { padding: 16, gap: 12 },
  socialCard: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 3,
  },
  socialCardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  socialAvatar: { fontSize: 28, marginRight: 10 },
  socialCardMeta: { flex: 1 },
  socialNickname: { fontSize: 14, fontWeight: '700', color: '#333' },
  socialDate: { fontSize: 12, color: '#999', marginTop: 1 },
  pickBtn: {
    backgroundColor: 'rgba(62,175,71,0.1)', borderRadius: 12,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  pickBtnText: { fontSize: 13, fontWeight: '600' },
  socialReason: { fontSize: 14, color: '#555', lineHeight: 21, marginBottom: 4 },
  socialExpand: { fontSize: 13, color: '#3EAF47', fontWeight: '500' },
  socialCardFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  socialGreenTag: { fontSize: 12, color: '#2D8B3E', fontWeight: '500' },
  socialCommentCount: { fontSize: 12, color: '#999' },
  socialEmpty: { alignItems: 'center', paddingTop: 80 },
  socialEmptyText: { fontSize: 15, color: '#aaa' },

  // ---- 访问用户 ----
  visitContainer: { flex: 1, backgroundColor: '#FAFFF5' },
  visitHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8,
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  visitTitle: { fontSize: 16, fontWeight: '700', color: '#333' },
  visitSky: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: H * 0.62,
    backgroundColor: `linear-gradient(180deg, ${SKY_TOP} 0%, ${SKY_BOTTOM} 100%)`,
  },
  visitGrass: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: H * 0.40,
    backgroundColor: GRASS_COLOR,
    borderTopLeftRadius: 30, borderTopRightRadius: 30,
  },
  visitHint: {
    position: 'absolute', bottom: H * 0.04, left: 0, right: 0,
    alignItems: 'center',
  },
  visitHintText: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },

  // ---- 访问香蕉详情 ----
  visitDetailCard: {
    width: W * 0.85, maxHeight: H * 0.65, backgroundColor: '#fff',
    borderRadius: 20, padding: 24,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 12, elevation: 10,
  },
  visitDetailDate: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 10 },
  visitDetailReason: { fontSize: 14, color: '#555', lineHeight: 21, marginBottom: 16, backgroundColor: '#F5F8F0', borderRadius: 10, padding: 12 },
  visitDetailHidden: { fontSize: 14, color: '#aaa', fontStyle: 'italic', marginBottom: 16, textAlign: 'center', paddingVertical: 12 },
  visitCommentSection: { marginBottom: 16 },
  visitCommentTitle: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
  visitCommentEmpty: { fontSize: 13, color: '#bbb', marginBottom: 8 },
  visitCommentItem: {
    backgroundColor: '#F8F8F8', borderRadius: 10, padding: 10,
    marginBottom: 6,
  },
  visitCommentUser: { fontSize: 12, fontWeight: '700', color: '#3EAF47', marginBottom: 2 },
  visitCommentText: { fontSize: 13, color: '#555' },
  visitCommentInputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginTop: 8, borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 10,
  },
  visitCommentInput: {
    flex: 1, backgroundColor: '#F5F5F5', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8, fontSize: 14,
  },
  visitCommentSend: { padding: 8 },

  // ---- 日历 ----
  calContainer: { flex: 1, backgroundColor: '#FAFFF5', paddingTop: 8 },
  calDayWrap: {
    width: 36, height: 42, alignItems: 'center', justifyContent: 'center',
  },
  calDayText: { fontSize: 15, color: '#333' },
  calDot: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
  calDotGreen: { backgroundColor: '#2D8B3E' },
  calDotYellow: { backgroundColor: '#D4A017' },
  calLegend: {
    flexDirection: 'row', justifyContent: 'center', gap: 24,
    paddingVertical: 16, backgroundColor: '#FAFFF5',
  },
  calLegendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  calLegendDot: { width: 10, height: 10, borderRadius: 5 },
  calLegendText: { fontSize: 13, color: '#666' },

  // ---- 我的 ----
  profileContainer: { flex: 1, backgroundColor: '#FAFFF5' },
  profileContent: { paddingBottom: 40 },
  profileAvatarSection: {
    alignItems: 'center', paddingTop: 30, paddingBottom: 24,
    backgroundColor: '#fff', borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
    marginBottom: 16,
  },
  profileAvatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(62,175,71,0.12)',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 12,
  },
  profileAvatarEmoji: { fontSize: 40 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  profileNickname: { fontSize: 18, fontWeight: '700', color: '#333' },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  editInput: {
    width: 140, height: 36, borderWidth: 1.5, borderColor: '#3EAF47',
    borderRadius: 10, paddingHorizontal: 10, fontSize: 15,
  },
  editSaveBtn: {
    backgroundColor: '#3EAF47', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6,
  },
  editSaveText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  editCancelText: { color: '#999', fontSize: 14 },

  statsGrid: {
    flexDirection: 'row', marginHorizontal: 16, gap: 10, marginBottom: 24,
  },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 16,
    padding: 16, alignItems: 'center',
    borderLeftWidth: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  statNumber: { fontSize: 28, fontWeight: '800', color: '#333' },
  statLabel: { fontSize: 11, color: '#999', marginTop: 4, fontWeight: '500' },
  statIcon: { fontSize: 16, marginTop: 4 },

  settingsSection: {
    marginHorizontal: 16, backgroundColor: '#fff',
    borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  settingsTitle: {
    fontSize: 13, fontWeight: '700', color: '#999',
    paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8,
    textTransform: 'uppercase',
  },
  settingItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#f0f0f0',
  },
  settingLabel: { fontSize: 15, color: '#333' },

  // ---- 关于 ----
  aboutCard: {
    width: W * 0.85, backgroundColor: '#fff', borderRadius: 20,
    padding: 28, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 12, elevation: 10,
  },
  aboutTitle: { fontSize: 22, fontWeight: '800', color: '#333', marginBottom: 4 },
  aboutVersion: { fontSize: 13, color: '#999', marginBottom: 16 },
  aboutDesc: { fontSize: 14, color: '#666', lineHeight: 22, textAlign: 'center', marginBottom: 16 },
  aboutFooter: { fontSize: 12, color: '#bbb', marginBottom: 16 },
});