import { useEffect } from 'react';
import { Animated, StyleSheet, useAnimatedValue, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '../../theme';

/** Pulsing block shown where content is still loading. Give it the size of that content. */
export default function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
    const opacity = useAnimatedValue(1);

    useEffect(() => {
        const pulse = Animated.loop(Animated.sequence([
            Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        ]));
        pulse.start();
        return () => pulse.stop();
    }, [opacity]);

    return <Animated.View style={[styles.shape, style, styles.color, { opacity }]} />;
}

const styles = StyleSheet.create({
    shape: { borderRadius: radius.sm },
    // Last, so a content style passed in for its size cannot hide the skeleton.
    color: { backgroundColor: colors.border },
});
