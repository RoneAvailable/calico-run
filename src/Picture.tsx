import { createElement } from 'react';
import { Image, Platform, View, type StyleProp, type ViewStyle } from 'react-native';

/** บนเว็บใช้ <img> จริง เพราะ html2canvas วาด Image ของ react-native-web แค่เท่าขนาดบนจอ รูปที่ส่งออกจะแตก */
export function Picture({ source, style, onLoadStart, onLoadEnd }: {
  source: { uri: string };
  style: StyleProp<ViewStyle>;
  onLoadStart?(): void;
  onLoadEnd?(): void;
}) {
  return (
    <View style={style}>
      {Platform.OS === 'web' ? (
        createElement('img', { src: source.uri, alt: '', draggable: false, style: { width: '100%', height: '100%', display: 'block' } })
      ) : (
        <Image source={source} onLoadStart={onLoadStart} onLoadEnd={onLoadEnd} style={{ width: '100%', height: '100%' }} />
      )}
    </View>
  );
}
