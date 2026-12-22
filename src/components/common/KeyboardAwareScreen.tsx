
import {
    useEffect,
    useRef,
    useState,
    type ReactNode,
    type ComponentRef,
} from 'react';

import {
    Keyboard,
    KeyboardAvoidingView,
    ScrollView,
    View,
    TextInput,
    StyleSheet,
    Platform,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import { colors } from '../../theme';

type KeyboardAwareScreenProps = {
    children: ReactNode;
    contentContainerStyle?: StyleProp<ViewStyle>;
};

export default function KeyboardAwareScreen({
    children,
    contentContainerStyle,
}: KeyboardAwareScreenProps) {
    const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
    const viewportRef = useRef<any>(null);

    const scrollOffset = useRef(0);
    const [keyboardVisible, setKeyboardVisible] = useState(false);

    useEffect(() => {
        let timeout: ReturnType<typeof setTimeout>;

        const subscription = Keyboard.addListener(
            'keyboardDidShow',
            () => {
                setKeyboardVisible(true);

                clearTimeout(timeout);

                timeout = setTimeout(() => {
                    const focusedInput =
                        TextInput.State.currentlyFocusedInput();

                    if (!focusedInput) return;

                    viewportRef.current?.measureInWindow(
                        (
                            _x: number,
                            scrollY: number,
                            _width: number,
                            scrollHeight: number
                        ) => {
                            const visibleBottom = scrollY + scrollHeight;

                            focusedInput.measureInWindow(
                                (_inputX, y, _inputWidth, height) => {
                                    const inputBottom = y + height;
                                    const gap = 12;

                                    const distance =
                                        inputBottom - visibleBottom + gap;

                                    if (distance > 0) {
                                        scrollRef.current?.scrollTo({
                                            y: scrollOffset.current + distance,
                                            animated: true,
                                        });
                                    }
                                }
                            );
                        }
                    );
                }, 150);
            }
        );

        const hideSubscription = Keyboard.addListener(
            'keyboardDidHide',
            () => {
                setKeyboardVisible(false);
                clearTimeout(timeout);
            }
        );

        return () => {
            subscription.remove();
            hideSubscription.remove();
            clearTimeout(timeout);
        };
    }, []);

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={
                Platform.OS === 'ios' ? 'padding' : 'height'
            }
        >
            <View
                ref={viewportRef}
                style={styles.viewport}
            >
                <ScrollView
                    ref={scrollRef}
                    style={styles.scrollView}
                    contentContainerStyle={[
                        styles.content,
                        contentContainerStyle,
                        keyboardVisible && styles.keyboardPadding,
                    ]}
                    onScroll={(event) => {
                        scrollOffset.current =
                            event.nativeEvent.contentOffset.y;
                    }}
                    scrollEventThrottle={16}
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="none"
                    scrollEnabled={true}
                    showsVerticalScrollIndicator={true}
                >
                    {children}
                </ScrollView>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },

    viewport: {
        flex: 1,
    },

    scrollView: {
        flex: 1,
    },

    content: {
        flexGrow: 1,
    },

    keyboardPadding: {
        paddingBottom: 32,
    },
});
