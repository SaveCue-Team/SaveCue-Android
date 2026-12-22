import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import HomeScreen from '@/screens/HomeScreen';
import { colors } from '@/theme';

export default function HomeRoute() {
    return (
        <SafeAreaView style={styles.screen}>
            <HomeScreen />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
});
