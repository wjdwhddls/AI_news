import { StyleSheet, View } from "react-native";
import { RouteProp, useRoute } from "@react-navigation/native";
import WebView from "react-native-webview";
import { RootStackParamList } from "../navigation/AppNavigator";
import { colors } from "../theme";
import LoadingSpinner from "../components/LoadingSpinner";

type Route = RouteProp<RootStackParamList, "NewsDetail">;

export default function NewsDetailScreen() {
  const { params } = useRoute<Route>();

  return (
    <View style={styles.container}>
      <WebView
        source={{ uri: params.sourceUrl }}
        startInLoadingState
        renderLoading={() => <LoadingSpinner />}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  webview: {
    flex: 1,
  },
});
