// 🎮 游戏账号管理 - Service Worker | Everdream
// 提供离线支持和PWA功能

const CACHE_NAME = 'game-account-manager-v2.0';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest'
];

// 安装事件 - 缓存静态资源
self.addEventListener('install', event => {
  console.log('Service Worker: Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Service Worker: Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('Service Worker: Static assets cached');
        return self.skipWaiting();
      })
  );
});

// 激活事件 - 清理旧缓存
self.addEventListener('activate', event => {
  console.log('Service Worker: Activating...');
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames
            .filter(cacheName => cacheName !== CACHE_NAME)
            .map(cacheName => {
              console.log('Service Worker: Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            })
        );
      })
      .then(() => {
        console.log('Service Worker: Activated');
        return self.clients.claim();
      })
  );
});

// 请求拦截 - 实现离线优先策略
self.addEventListener('fetch', event => {
  const { request } = event;
  
  // 只处理同源请求
  if (!request.url.startsWith(self.location.origin)) {
    return;
  }
  
  event.respondWith(
    caches.match(request)
      .then(cachedResponse => {
        // 如果有缓存，优先使用缓存
        if (cachedResponse) {
          console.log('Service Worker: Serving from cache:', request.url);
          return cachedResponse;
        }
        
        // 没有缓存则请求网络
        console.log('Service Worker: Fetching from network:', request.url);
        return fetch(request)
          .then(response => {
            // 检查响应是否有效
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            
            // 克隆响应进行缓存
            const responseToCache = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(request, responseToCache);
                console.log('Service Worker: Cached new resource:', request.url);
              });
            
            return response;
          })
          .catch(() => {
            // 网络请求失败，返回离线页面
            if (request.destination === 'document') {
              return caches.match('./index.html');
            }
          });
      })
  );
});

// 后台同步支持（未来扩展）
self.addEventListener('sync', event => {
  if (event.tag === 'background-sync') {
    console.log('Service Worker: Background sync triggered');
    // 这里可以添加后台数据同步逻辑
  }
});

// 推送通知支持（未来扩展）
self.addEventListener('push', event => {
  if (event.data) {
    const data = event.data.json();
    console.log('Service Worker: Push received:', data);
    
    const options = {
      body: data.body,
      icon: './manifest.webmanifest', // 使用应用图标
      badge: './manifest.webmanifest',
      vibrate: [200, 100, 200],
      data: data,
      actions: [
        {
          action: 'view',
          title: '查看详情'
        },
        {
          action: 'close',
          title: '关闭'
        }
      ]
    };
    
    event.waitUntil(
      self.registration.showNotification(data.title, options)
    );
  }
});

// 通知点击处理
self.addEventListener('notificationclick', event => {
  event.notification.close();
  
  if (event.action === 'view') {
    event.waitUntil(
      clients.openWindow('./')
    );
  }
});

// 错误处理
self.addEventListener('error', event => {
  console.error('Service Worker error:', event.error);
});

self.addEventListener('unhandledrejection', event => {
  console.error('Service Worker unhandled rejection:', event.reason);
});

console.log('Service Worker: Script loaded');