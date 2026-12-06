import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { CreateOrderScreen } from './components/CreateOrderScreen';
import { DashboardScreen } from './components/DashboardScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { LoginScreen } from './components/LoginScreen';
import { NotificationsScreen } from './components/NotificationsScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OwnerDrawer } from './components/OwnerDrawer';
import { OwnerPanelScreen } from './components/OwnerPanelScreen';
import { OwnerPinModal } from './components/OwnerPinModal';
import { OrdersScreen } from './components/OrdersScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { OrderSubmittedModal, QuoteApprovalModal } from './components/QuoteModals';
import { SettingsScreen } from './components/SettingsScreen';
import { AuthService } from './services/AuthService';
import { NotificationService } from './services/NotificationService';
import { OrderService } from './services/OrderService';
import { DEFAULT_PORTFOLIO_SAMPLES, PortfolioService } from './services/PortfolioService';
import { DEFAULT_STUDIO_SETTINGS, SettingsService } from './services/SettingsService';
import type {
  OrderStatus,
  OwnerTabId,
  PaymentStatus,
  PortfolioSample,
  ScreenId,
  StudioNotification,
  StudioSettings,
  ThumbnailOrder,
  UserProfile,
} from './types/studio';

function StudioApp() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeScreen, setActiveScreen] = useState<ScreenId>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Owner PIN security held strictly in JS memory
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [ownerPinModalOpen, setOwnerPinModalOpen] = useState(false);
  const [pendingOwnerTab, setPendingOwnerTab] = useState<OwnerTabId>('orders');
  const [ownerTab, setOwnerTab] = useState<OwnerTabId>('orders');

  const [orders, setOrders] = useState<ThumbnailOrder[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioSample[]>(DEFAULT_PORTFOLIO_SAMPLES);
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_STUDIO_SETTINGS);
  const [notifications, setNotifications] = useState<StudioNotification[]>([]);

  const [prefillSampleTitle, setPrefillSampleTitle] = useState('');
  const [submittedModalOrderId, setSubmittedModalOrderId] = useState<string | null>(null);
  const [approvalModalOrderId, setApprovalModalOrderId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const autoQuoteProcessedRef = useRef<Set<string>>(new Set());

  // 1. Auth subscription
  useEffect(() => {
    const unsub = AuthService.subscribeAuth((nextUser, ready) => {
      setUser(nextUser);
      setAuthReady(ready);
    });
    return unsub;
  }, []);

  // 2. Load studio settings
  useEffect(() => {
    if (!authReady) return;
    void SettingsService.loadSettings(authReady, user).then(setSettings);
  }, [authReady, user]);

  // 3. Portfolio subscription
  useEffect(() => {
    if (!authReady) return;
    const unsub = PortfolioService.subscribePortfolio(authReady, user, setPortfolio);
    return unsub;
  }, [authReady, user]);

  // 4. Orders subscription
  useEffect(() => {
    if (!authReady || !user) {
      setOrders([]);
      return;
    }
    const unsub = OrderService.subscribeOrders(
      authReady,
      user,
      Boolean(ownerToken),
      setOrders
    );
    return unsub;
  }, [authReady, user, ownerToken]);

  // 5. Notifications subscription
  useEffect(() => {
    if (!authReady || !user) {
      setNotifications([]);
      return;
    }
    const unsub = NotificationService.subscribeNotifications(
      authReady,
      user,
      setNotifications
    );
    return unsub;
  }, [authReady, user]);

  // 6. Active 1-second ticker when any order is awaiting the 30s quote
  const hasAwaitingQuote = useMemo(
    () => orders.some((o) => o.status === 'Awaiting owner quote'),
    [orders]
  );

  useEffect(() => {
    if (!hasAwaitingQuote && !submittedModalOrderId) return;
    setNowMs(Date.now());
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [hasAwaitingQuote, submittedModalOrderId]);

  // 7. Auto-quote trigger when 30-second countdown reaches 0
  useEffect(() => {
    if (!user) return;
    for (const order of orders) {
      if (
        order.status === 'Awaiting owner quote' &&
        order.quoteDeadlineMs > 0 &&
        nowMs >= order.quoteDeadlineMs &&
        !autoQuoteProcessedRef.current.has(order.id)
      ) {
        autoQuoteProcessedRef.current.add(order.id);
        void (async () => {
          const updated = await OrderService.applyAutoQuote(order, settings, user);
          setOrders((prev) =>
            prev.map((o) => (o.id === updated.id ? updated : o))
          );
          await NotificationService.addNotification(order.clientUid, user, {
            orderId: order.id,
            titleEn: `Quote Ready for ${order.title}: ₹${updated.price}`,
            titleHi: `${order.title} के लिए कीमत तैयार है: ₹${updated.price}`,
            bodyEn: `Estimated delivery: ${updated.deliveryHours} hours. Please approve Yes or No.`,
            bodyHi: `अनुमानित डिलीवरी: ${updated.deliveryHours} घंटे। कृपया हाँ या नहीं चुनें।`,
          });
          setSubmittedModalOrderId((curr) => (curr === order.id ? null : curr));
          setApprovalModalOrderId(order.id);
        })();
      }
    }
  }, [nowMs, orders, settings, user]);

  // Clear unread notifications when visiting notificationsScreen
  useEffect(() => {
    if (activeScreen === 'notificationsScreen' && user) {
      const hasUnread = notifications.some((n) => !n.read);
      if (hasUnread) {
        void NotificationService.markAllRead(user, notifications);
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      }
    }
  }, [activeScreen, notifications, user]);

  const handleNavigate = useCallback((screen: ScreenId) => {
    setActiveScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectOwnerTab = useCallback(
    (tab: OwnerTabId) => {
      if (ownerToken) {
        setOwnerTab(tab);
        handleNavigate('ownerScreen');
      } else {
        setPendingOwnerTab(tab);
        setOwnerPinModalOpen(true);
      }
    },
    [handleNavigate, ownerToken]
  );

  const handleOrderCreated = async (created: ThumbnailOrder) => {
    if (!user) return;
    setOrders((prev) => {
      if (prev.some((o) => o.id === created.id)) return prev;
      return [created, ...prev];
    });
    await NotificationService.addNotification(user.uid, user, {
      orderId: created.id,
      titleEn: `Order ${created.id} Submitted`,
      titleHi: `ऑर्डर ${created.id} सबमिट हो गया`,
      bodyEn: `Your request "${created.title}" is awaiting a quote (30s timer started).`,
      bodyHi: `आपका ऑर्डर "${created.title}" प्राप्त हुआ। 30 सेकंड में कीमत मिलेगी।`,
    });
    setPrefillSampleTitle('');
    setSubmittedModalOrderId(created.id);
    handleNavigate('ordersScreen');
  };

  const handleClientDecision = async (
    order: ThumbnailOrder,
    decision: 'Yes' | 'No'
  ) => {
    if (!user) return;
    const updated = await OrderService.submitClientDecision(order, decision, user);
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    setApprovalModalOrderId(null);

    await NotificationService.addNotification(order.clientUid, user, {
      orderId: order.id,
      titleEn:
        decision === 'Yes'
          ? `Order ${order.id} Approved`
          : `Order ${order.id} Cancelled`,
      titleHi:
        decision === 'Yes'
          ? `ऑर्डर ${order.id} स्वीकृत`
          : `ऑर्डर ${order.id} रद्द किया गया`,
      bodyEn:
        decision === 'Yes'
          ? `You accepted ₹${order.price}. Designing starts shortly.`
          : 'You declined the quote and cancelled this order.',
      bodyHi:
        decision === 'Yes'
          ? `आपने ₹${order.price} की कीमत स्वीकार कर ली है। जल्द डिज़ाइन शुरू होगा।`
          : 'आपने यह ऑर्डर रद्द कर दिया है।',
    });
  };

  const handleOwnerSendQuote = async (
    order: ThumbnailOrder,
    price: number,
    deliveryHours: number
  ) => {
    const updated = await OrderService.sendOwnerQuote(
      order,
      price,
      deliveryHours,
      user
    );
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    await NotificationService.addNotification(order.clientUid, user, {
      orderId: order.id,
      titleEn: `Custom Quote for ${order.id}: ₹${updated.price}`,
      titleHi: `ऑर्डर ${order.id} की कीमत: ₹${updated.price}`,
      bodyEn: `Owner quoted ₹${updated.price} with ${updated.deliveryHours} hours delivery.`,
      bodyHi: `ओनर ने ₹${updated.price} और ${updated.deliveryHours} घंटे का समय भेजा है।`,
    });
    if (user && order.clientUid === user.uid) {
      setSubmittedModalOrderId(null);
      setApprovalModalOrderId(order.id);
    }
  };

  const handleOwnerUpdateOrder = async (
    order: ThumbnailOrder,
    updates: { status?: OrderStatus; payment?: PaymentStatus; ownerNote?: string }
  ) => {
    const updated = await OrderService.updateOwnerOrder(order, updates, user);
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));

    if (updates.status === 'Completed') {
      await NotificationService.addNotification(order.clientUid, user, {
        orderId: order.id,
        titleEn: `Thumbnail Completed for ${order.id}!`,
        titleHi: `ऑर्डर ${order.id} का थंबनेल तैयार है!`,
        bodyEn:
          'Your thumbnail is ready. Check WhatsApp for payment QR details and final delivery.',
        bodyHi:
          'आपका थंबनेल पूरा हो गया है। पेमेंट QR और फाइनल फाइल के लिए व्हाट्सऐप देखें।',
      });
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0b1020] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="text-2xl font-extrabold text-white">
            THUMB <span className="text-[#b9a1ff]">CRAFT</span>
          </div>
          <p className="text-xs text-slate-400">Loading studio workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          setActiveScreen('dashboard');
        }}
      />
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const submittedOrder =
    orders.find((o) => o.id === submittedModalOrderId) || null;
  const approvalOrder =
    orders.find((o) => o.id === approvalModalOrderId) || null;

  return (
    <div className="min-h-screen bg-[#0b1020] text-slate-100 pb-24">
      <Header
        user={user}
        activeScreen={activeScreen}
        unreadCount={unreadCount}
        onOpenDrawer={() => setDrawerOpen(true)}
        onNavigate={handleNavigate}
        onLogout={() => {
          setOwnerToken(null);
          void AuthService.logout().then(() => setUser(null));
        }}
      />

      <OwnerDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSelectOwnerTab={handleSelectOwnerTab}
      />

      <main>
        {(activeScreen === 'dashboard' || activeScreen === 'notesScreen') && (
          <DashboardScreen
            user={user}
            orders={orders}
            portfolio={portfolio}
            settings={settings}
            nowMs={nowMs}
            onNavigate={handleNavigate}
            onUseSampleTitle={(sampleTitle) => {
              setPrefillSampleTitle(`Style like: ${sampleTitle}`);
              handleNavigate('createScreen');
            }}
          />
        )}

        {activeScreen === 'createScreen' && (
          <CreateOrderScreen
            user={user}
            prefillTitle={prefillSampleTitle}
            onBack={() => handleNavigate('dashboard')}
            onOrderCreated={(order) => void handleOrderCreated(order)}
          />
        )}

        {activeScreen === 'ordersScreen' && (
          <OrdersScreen
            orders={orders}
            nowMs={nowMs}
            onDecision={(order, d) => void handleClientDecision(order, d)}
            onNavigate={handleNavigate}
          />
        )}

        {activeScreen === 'notificationsScreen' && (
          <NotificationsScreen
            notifications={notifications}
            onClearAll={() => {
              void NotificationService.clearAll(user, notifications);
              setNotifications([]);
            }}
          />
        )}

        {activeScreen === 'profileScreen' && (
          <ProfileScreen
            user={user}
            onBack={() => handleNavigate('dashboard')}
            onSaveName={async (newName) => {
              const updated = await AuthService.updateProfileName(user, newName);
              setUser(updated);
            }}
          />
        )}

        {activeScreen === 'settingsScreen' && (
          <SettingsScreen
            user={user}
            settings={settings}
            onBack={() => handleNavigate('dashboard')}
            onNavigate={handleNavigate}
          />
        )}

        {activeScreen === 'ownerScreen' && ownerToken && (
          <OwnerPanelScreen
            activeTab={ownerTab}
            orders={orders}
            portfolio={portfolio}
            settings={settings}
            onChangeTab={setOwnerTab}
            onLockPanel={() => {
              setOwnerToken(null);
              handleNavigate('dashboard');
            }}
            onSendQuote={handleOwnerSendQuote}
            onUpdateOrder={handleOwnerUpdateOrder}
            onAddSample={async (title, imageUrl) => {
              const next = await PortfolioService.addSample(
                title,
                imageUrl,
                user,
                ownerToken
              );
              setPortfolio(next);
            }}
            onRemoveSample={async (sampleId) => {
              const next = await PortfolioService.removeSample(
                sampleId,
                user,
                ownerToken
              );
              setPortfolio(next);
            }}
            onSavePricing={async (price, hours) => {
              const next = await SettingsService.savePricingSettings(
                price,
                hours,
                settings,
                user,
                ownerToken
              );
              setSettings(next);
            }}
            onSaveContacts={async (contacts) => {
              const next = await SettingsService.saveContactSettings(
                contacts,
                settings,
                user,
                ownerToken
              );
              setSettings(next);
            }}
            onSaveApk={async (apk) => {
              const next = await SettingsService.saveApkSettings(
                apk,
                settings,
                user,
                ownerToken
              );
              setSettings(next);
            }}
          />
        )}
      </main>

      <BottomNav
        activeScreen={activeScreen}
        ordersCount={orders.length}
        onNavigate={handleNavigate}
      />

      <OwnerPinModal
        open={ownerPinModalOpen}
        onClose={() => setOwnerPinModalOpen(false)}
        onUnlocked={(token) => {
          setOwnerToken(token);
          setOwnerPinModalOpen(false);
          setOwnerTab(pendingOwnerTab);
          handleNavigate('ownerScreen');
        }}
      />

      <OrderSubmittedModal
        order={submittedOrder}
        settings={settings}
        nowMs={nowMs}
        onClose={() => setSubmittedModalOrderId(null)}
      />

      <QuoteApprovalModal
        order={approvalOrder}
        onDecision={(order, d) => void handleClientDecision(order, d)}
        onDismiss={() => setApprovalModalOrderId(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioApp />
      <OfflineIndicator />
    </ErrorBoundary>
  );
}
