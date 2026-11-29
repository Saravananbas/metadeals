import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'api.dart';
import 'auth.dart';
import 'brand.dart';
import 'onboarding.dart';
import 'saved_store.dart';
import 'web_tab.dart';
import 'widgets.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final saved = SavedStore();
  await saved.load();
  sharedSaved = saved;
  final prefs = await SharedPreferences.getInstance();
  // Signed in natively, or recently signed in / skipped (7 days): straight to the app.
  final skipUntil = prefs.getInt('login_skip_until') ?? 0;
  final signedIn = await AppAuth.instance.signedIn;
  appStage.value = !(prefs.getBool('onboarded_v1') ?? false)
      ? Stage.onboarding
      : (signedIn || skipUntil > DateTime.now().millisecondsSinceEpoch) ? Stage.app : Stage.login;
  runApp(MetaDealsApp(api: Api(), saved: saved));
}

class MetaDealsApp extends StatelessWidget {
  const MetaDealsApp({super.key, required this.api, required this.saved});
  final Api api;
  final SavedStore saved;

  Future<void> _finishOnboarding() async {
    (await SharedPreferences.getInstance()).setBool('onboarded_v1', true);
    appStage.value = Stage.login;
  }

  Future<void> _skipLogin() async {
    (await SharedPreferences.getInstance()).setInt('login_skip_until', DateTime.now().add(const Duration(days: 7)).millisecondsSinceEpoch);
    appStage.value = Stage.app;
  }

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'MetaDeals4U',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          useMaterial3: true,
          colorScheme: ColorScheme.fromSeed(seedColor: brandPurple),
          scaffoldBackgroundColor: const Color(0xFFF1F0FF),
          appBarTheme: const AppBarTheme(backgroundColor: Color(0xFFF1F0FF), surfaceTintColor: Colors.transparent),
          cardTheme: const CardThemeData(color: Colors.white, elevation: 1),
        ),
        home: ValueListenableBuilder<Stage>(
          valueListenable: appStage,
          builder: (_, stage, _) => switch (stage) {
            Stage.loading => const Scaffold(body: Center(child: CircularProgressIndicator())),
            Stage.onboarding => Onboarding(onDone: _finishOnboarding),
            Stage.login => LoginGate(onDone: () => appStage.value = Stage.app, onSkip: _skipLogin),
            Stage.app => Shell(api: api, saved: saved),
          },
        ),
      );
}

/// The whole app is the mobile website (its own header, search, bottom bar and pages), so the app and the phone browser look the same.
/// Android's Back button goes back inside the site first, and only leaves the app from the first page.
class Shell extends StatefulWidget {
  const Shell({super.key, required this.api, required this.saved});
  final Api api;
  final SavedStore saved;

  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  final _site = GlobalKey<WebBodyState>();

  @override
  Widget build(BuildContext context) => PopScope(
        canPop: false,
        onPopInvokedWithResult: (didPop, _) async {
          if (didPop) return;
          if (await _site.currentState?.goBackIfPossible() ?? false) return;
          SystemNavigator.pop();
        },
        child: Scaffold(body: SafeArea(child: WebBody(key: _site, path: '/'))),
      );
}
