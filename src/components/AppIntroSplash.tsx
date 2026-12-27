import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Animated, TouchableOpacity, Text, Platform } from 'react-native';
import { WebView } from 'react-native-webview';

interface AppIntroSplashProps {
  onFinish: () => void;
  duration?: number;
}

const INTRO_CSS = `
  @keyframes duvansi_scrolling {
    0% {
      transform: translateX(-100%);
    }
    100% {
      transform: translateX(100%);
    }
  }

  @keyframes duvansi_shadow {
    0% {
      background-position: -98% 0;
    }
    100% {
      background-position: 102% 0;
    }
  }

  @keyframes duvansi_wobble {
    0% {
      transform: translateX(-90%);
    }
    50% {
      transform: translateX(90%);
    }
    100% {
      transform: translateX(-90%);
    }
  }

  .duvansi-intro-wrapper {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    background-color: #050505;
  }

  .duvansi-loader {
    --main-size: 3em;
    --text-color: #ffffff;
    --shine-color: #ffffff40;
    --shadow-color: #aaaaaa;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    overflow: hidden;
    user-select: none;
    position: relative;
    font-size: var(--main-size);
    font-weight: 900;
    text-transform: uppercase;
    color: var(--text-color);
    width: 7.3em;
    height: 1.5em;
    filter: drop-shadow(0 0 0.05em var(--shine-color));
  }

  .duvansi-loader .text-slices-container {
    width: 100%;
    height: 1em;
    position: relative;
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .duvansi-loader .text {
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    position: absolute;
    letter-spacing: 0.05em;
  }

  .duvansi-loader .text:nth-child(1) {
    clip-path: polygon(0% 0%, 11.11% 0%, 11.11% 100%, 0% 100%);
    font-size: calc(var(--main-size) / 20);
    margin-left: -2.1em;
    opacity: 0.6;
  }

  .duvansi-loader .text:nth-child(2) {
    clip-path: polygon(11.11% 0%, 22.22% 0%, 22.22% 100%, 11.11% 100%);
    font-size: calc(var(--main-size) / 16);
    margin-left: -0.98em;
    opacity: 0.7;
  }

  .duvansi-loader .text:nth-child(3) {
    clip-path: polygon(22.22% 0%, 33.33% 0%, 33.33% 100%, 22.22% 100%);
    font-size: calc(var(--main-size) / 13);
    margin-left: -0.33em;
    opacity: 0.8;
  }

  .duvansi-loader .text:nth-child(4) {
    clip-path: polygon(33.33% 0%, 44.44% 0%, 44.44% 100%, 33.33% 100%);
    font-size: calc(var(--main-size) / 11);
    margin-left: -0.05em;
    opacity: 0.9;
  }

  .duvansi-loader .text:nth-child(5) {
    clip-path: polygon(44.44% 0%, 55.55% 0%, 55.55% 100%, 44.44% 100%);
    font-size: calc(var(--main-size) / 10);
    margin-left: 0em;
    opacity: 1;
  }

  .duvansi-loader .text:nth-child(6) {
    clip-path: polygon(55.55% 0%, 66.66% 0%, 66.66% 100%, 55.55% 100%);
    font-size: calc(var(--main-size) / 11);
    margin-left: 0.05em;
    opacity: 0.9;
  }

  .duvansi-loader .text:nth-child(7) {
    clip-path: polygon(66.66% 0%, 77.77% 0%, 77.77% 100%, 66.66% 100%);
    font-size: calc(var(--main-size) / 13);
    margin-left: 0.33em;
    opacity: 0.8;
  }

  .duvansi-loader .text:nth-child(8) {
    clip-path: polygon(77.77% 0%, 88.88% 0%, 88.88% 100%, 77.77% 100%);
    font-size: calc(var(--main-size) / 16);
    margin-left: 0.98em;
    opacity: 0.7;
  }

  .duvansi-loader .text:nth-child(9) {
    clip-path: polygon(88.88% 0%, 100% 0%, 100% 100%, 88.88% 100%);
    font-size: calc(var(--main-size) / 20);
    margin-left: 2.1em;
    opacity: 0.6;
  }

  .duvansi-loader .text span {
    display: inline-block;
    animation:
      duvansi_scrolling 2s cubic-bezier(0.1, 0.6, 0.9, 0.4) infinite,
      duvansi_shadow 2s cubic-bezier(0.1, 0.6, 0.9, 0.4) infinite;
  }

  .duvansi-loader .text:nth-child(1) span {
    background: linear-gradient(to right, var(--text-color) 4%, var(--shadow-color) 7%);
    background-size: 200% auto;
    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
  }

  .duvansi-loader .text:nth-child(2) span {
    background: linear-gradient(to right, var(--text-color) 9%, var(--shadow-color) 13%);
    background-size: 200% auto;
    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
  }

  .duvansi-loader .text:nth-child(3) span {
    background: linear-gradient(to right, var(--text-color) 15%, var(--shadow-color) 18%);
    background-size: 200% auto;
    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
  }

  .duvansi-loader .text:nth-child(4) span {
    background: linear-gradient(to right, var(--text-color) 20%, var(--shadow-color) 23%);
    background-size: 200% auto;
    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
  }

  .duvansi-loader .text:nth-child(6) span {
    background: linear-gradient(to right, var(--shadow-color) 29%, var(--text-color) 32%);
    background-size: 200% auto;
    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
  }

  .duvansi-loader .text:nth-child(7) span {
    background: linear-gradient(to right, var(--shadow-color) 34%, var(--text-color) 37%);
    background-size: 200% auto;
    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
  }

  .duvansi-loader .text:nth-child(8) span {
    background: linear-gradient(to right, var(--shadow-color) 39%, var(--text-color) 42%);
    background-size: 200% auto;
    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
  }

  .duvansi-loader .text:nth-child(9) span {
    background: linear-gradient(to right, var(--shadow-color) 45%, var(--text-color) 48%);
    background-size: 200% auto;
    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
  }

  .duvansi-loader .line {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    height: 0.05em;
    width: calc(var(--main-size) / 2);
    margin-top: 0.4em;
    border-radius: 0.05em;
  }

  .duvansi-loader .line::before {
    content: "";
    position: absolute;
    height: 100%;
    width: 100%;
    background-color: var(--text-color);
    opacity: 0.3;
  }

  .duvansi-loader .line::after {
    content: "";
    position: absolute;
    height: 100%;
    width: 100%;
    background-color: var(--text-color);
    border-radius: 0.05em;
    transform: translateX(-90%);
    animation: duvansi_wobble 2s cubic-bezier(0.5, 0.8, 0.5, 0.2) infinite;
  }
`;

const DUVANSI_INTRO_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%;
      height: 100%;
      background-color: #050505;
      overflow: hidden;
      display: flex;
      justify-content: center;
      align-items: center;
      user-select: none;
      -webkit-user-select: none;
      -webkit-font-smoothing: antialiased;
    }
    ${INTRO_CSS}
  </style>
</head>
<body>
  <div class="duvansi-intro-wrapper">
    <div class="duvansi-loader">
      <div class="text-slices-container">
        <div class="text"><span>duvansi</span></div>
        <div class="text"><span>duvansi</span></div>
        <div class="text"><span>duvansi</span></div>
        <div class="text"><span>duvansi</span></div>
        <div class="text"><span>duvansi</span></div>
        <div class="text"><span>duvansi</span></div>
        <div class="text"><span>duvansi</span></div>
        <div class="text"><span>duvansi</span></div>
        <div class="text"><span>duvansi</span></div>
      </div>
      <div class="line"></div>
    </div>
  </div>
</body>
</html>
`;

export const AppIntroSplash: React.FC<AppIntroSplashProps> = ({
  onFinish,
  duration = 2600,
}) => {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(0.96)).current;
  const [exiting, setExiting] = useState(false);

  // Inject CSS once into document head for Web
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      if (!document.getElementById('duvansi-intro-style')) {
        const style = document.createElement('style');
        style.id = 'duvansi-intro-style';
        style.innerHTML = INTRO_CSS;
        document.head.appendChild(style);
      }
    }
  }, []);

  // Animations & Auto finish
  useEffect(() => {
    // Entrance spring
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 60,
      friction: 7,
      useNativeDriver: true,
    }).start();

    // Auto finish timer
    const timer = setTimeout(() => {
      handleExit();
    }, duration);

    return () => clearTimeout(timer);
  }, []);

  const handleExit = () => {
    if (exiting) return;
    setExiting(true);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1.05,
        duration: 450,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onFinish();
    });
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.touchArea}
        activeOpacity={1}
        onPress={handleExit}
      >
        {Platform.OS === 'web' ? (
          <div
            className="duvansi-intro-wrapper"
            dangerouslySetInnerHTML={{
              __html: `
                <div class="duvansi-loader">
                  <div class="text-slices-container">
                    <div class="text"><span>duvansi</span></div>
                    <div class="text"><span>duvansi</span></div>
                    <div class="text"><span>duvansi</span></div>
                    <div class="text"><span>duvansi</span></div>
                    <div class="text"><span>duvansi</span></div>
                    <div class="text"><span>duvansi</span></div>
                    <div class="text"><span>duvansi</span></div>
                    <div class="text"><span>duvansi</span></div>
                    <div class="text"><span>duvansi</span></div>
                  </div>
                  <div class="line"></div>
                </div>
              `,
            }}
          />
        ) : (
          <View style={styles.webViewWrapper} pointerEvents="none">
            <WebView
              originWhitelist={['*']}
              source={{ html: DUVANSI_INTRO_HTML }}
              style={styles.webView}
              containerStyle={styles.webViewContainer}
              scrollEnabled={false}
              pointerEvents="none"
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
              androidLayerType="hardware"
              javaScriptEnabled={true}
              domStorageEnabled={true}
              scalesPageToFit={false}
            />
          </View>
        )}

        <View style={styles.skipHintWrapper}>
          <Text style={styles.skipHintText}>Chạm bất kỳ để tiếp tục</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#050505',
    zIndex: 99999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  touchArea: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  skipHintWrapper: {
    position: 'absolute',
    bottom: 40,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 9999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  skipHintText: {
    color: '#71717A',
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  webViewWrapper: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#050505',
  },
  webViewContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: '#050505',
  },
  webView: {
    backgroundColor: '#050505',
    width: '100%',
    height: '100%',
  },
});
