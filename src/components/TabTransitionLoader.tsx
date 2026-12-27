import React, { useEffect } from 'react';
import { StyleSheet, View, Animated, Platform } from 'react-native';
import { WebView } from 'react-native-webview';

interface TabTransitionLoaderProps {
  visible: boolean;
}

const TAB_LOADER_CSS = `
  .tab-loader-wrapper {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    pointer-events: none;
    transform: translateZ(0);
  }

  .tab-loader-box {
    width: 90px;
    height: 52px;
    position: relative;
    user-select: none;
    transform: translateZ(0);
    will-change: transform;
  }

  .tab-loader-text {
    position: absolute;
    top: 0;
    left: 0;
    padding: 0;
    margin: 0;
    color: #C8B6FF;
    animation: tab_text_713 1.5s cubic-bezier(0.25, 1, 0.5, 1) both infinite;
    font-size: 0.85rem;
    letter-spacing: 1.5px;
    font-weight: 700;
    text-transform: lowercase;
    transform: translateZ(0);
    will-change: transform, letter-spacing;
  }

  .tab-load {
    background-color: #9A79FF;
    border-radius: 50px;
    display: block;
    height: 15px;
    width: 15px;
    bottom: 2px;
    position: absolute;
    transform: translateX(68px) translateZ(0);
    animation: tab_loading_713 1.5s cubic-bezier(0.25, 1, 0.5, 1) both infinite;
    box-shadow: 0 0 18px rgba(154, 121, 255, 0.65);
    will-change: transform, width;
  }

  .tab-load::before {
    position: absolute;
    content: "";
    width: 100%;
    height: 100%;
    background-color: #D1C2FF;
    border-radius: inherit;
    animation: tab_loading2_713 1.5s cubic-bezier(0.25, 1, 0.5, 1) both infinite;
    will-change: transform, width;
    transform: translateZ(0);
  }

  @keyframes tab_text_713 {
    0% {
      letter-spacing: 1px;
      transform: translateX(0px) translateZ(0);
    }
    40% {
      letter-spacing: 2.5px;
      transform: translateX(28px) translateZ(0);
    }
    80% {
      letter-spacing: 1px;
      transform: translateX(36px) translateZ(0);
    }
    90% {
      letter-spacing: 2px;
      transform: translateX(0px) translateZ(0);
    }
    100% {
      letter-spacing: 1px;
      transform: translateX(0px) translateZ(0);
    }
  }

  @keyframes tab_loading_713 {
    0% {
      width: 15px;
      transform: translateX(0px) translateZ(0);
    }
    40% {
      width: 100%;
      transform: translateX(0px) translateZ(0);
    }
    80% {
      width: 15px;
      transform: translateX(68px) translateZ(0);
    }
    90% {
      width: 100%;
      transform: translateX(0px) translateZ(0);
    }
    100% {
      width: 15px;
      transform: translateX(0px) translateZ(0);
    }
  }

  @keyframes tab_loading2_713 {
    0% {
      transform: translateX(0px) translateZ(0);
      width: 15px;
    }
    40% {
      transform: translateX(0%) translateZ(0);
      width: 80%;
    }
    80% {
      width: 100%;
      transform: translateX(0px) translateZ(0);
    }
    90% {
      width: 80%;
      transform: translateX(15px) translateZ(0);
    }
    100% {
      transform: translateX(0px) translateZ(0);
      width: 15px;
    }
  }
`;

const TAB_LOADER_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%;
      height: 100%;
      background: transparent !important;
      overflow: hidden;
      display: flex;
      justify-content: center;
      align-items: center;
      -webkit-font-smoothing: antialiased;
    }
    ${TAB_LOADER_CSS}
  </style>
</head>
<body>
  <div class="tab-loader-wrapper">
    <div class="tab-loader-box">
      <span class="tab-loader-text">loading</span>
      <span class="tab-load"></span>
    </div>
  </div>
</body>
</html>
`;

export const TabTransitionLoader: React.FC<TabTransitionLoaderProps> = ({ visible }) => {
  const fadeAnim = React.useRef(new Animated.Value(visible ? 1 : 0)).current;
  const [hasRendered, setHasRendered] = React.useState(visible);

  // Inject CSS once for Web
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      let style = document.getElementById('tab-loader-style') as HTMLStyleElement | null;
      if (!style) {
        style = document.createElement('style');
        style.id = 'tab-loader-style';
        document.head.appendChild(style);
      }
      style.innerHTML = TAB_LOADER_CSS;
    }
  }, []);

  useEffect(() => {
    if (visible) {
      setHasRendered(true);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  // Once rendered, stay mounted (hidden with opacity 0 & pointerEvents none) to avoid WebView re-initialization lag
  if (!hasRendered && !visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.overlay,
        {
          opacity: fadeAnim,
        },
      ]}
    >
      <View style={styles.cleanLoaderContainer}>
        {Platform.OS === 'web' ? (
          <div
            className="tab-loader-wrapper"
            dangerouslySetInnerHTML={{
              __html: `
                <div class="tab-loader-box">
                  <span class="tab-loader-text">loading</span>
                  <span class="tab-load"></span>
                </div>
              `,
            }}
          />
        ) : (
          <WebView
            originWhitelist={['*']}
            source={{ html: TAB_LOADER_HTML }}
            style={styles.webView}
            containerStyle={styles.webViewContainer}
            scrollEnabled={false}
            pointerEvents="none"
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            opaque={false}
            androidLayerType="hardware"
            javaScriptEnabled={true}
            domStorageEnabled={true}
          />
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 90,
  },
  cleanLoaderContainer: {
    width: 120,
    height: 70,
    justifyContent: 'center',
    alignItems: 'center',
  },
  webViewContainer: {
    width: 110,
    height: 65,
    backgroundColor: 'transparent',
  },
  webView: {
    backgroundColor: 'transparent',
    width: 110,
    height: 65,
  },
});
