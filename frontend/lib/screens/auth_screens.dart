import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../core/config/app_config.dart';
import '../core/theme/app_theme.dart';
import '../state/providers.dart';
import '../widgets/common_widgets.dart';

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});
  @override Widget build(BuildContext context) => Scaffold(body: SafeArea(child: Padding(padding: const EdgeInsets.fromLTRB(24, 28, 24, 24), child: Column(children: [
    const Row(children: [CampusLogo(size: 46), SizedBox(width: 10), Text('CampusOne', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w900))]),
    const Spacer(),
    Expanded(flex: 5, child: Image.asset('assets/images/onboarding_students.png', fit: BoxFit.contain)),
    const SizedBox(height: 12),
    const Text('One Campus. One App.', textAlign: TextAlign.center, style: TextStyle(fontSize: 31, fontWeight: FontWeight.w900, height: 1.05)),
    const SizedBox(height: 10),
    const Text('Everything you need for college life — together in one simple place.', textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted, fontSize: 15, height: 1.5)),
    const SizedBox(height: 24),
    SizedBox(width: double.infinity, height: 54, child: FilledButton(onPressed: () => context.go('/login'), child: const Text('Get Started'))),
    const SizedBox(height: 12),
    TextButton(onPressed: () => context.go('/register'), child: const Text('Create a new account')),
  ]))));
}

class LoginScreen extends ConsumerStatefulWidget { const LoginScreen({super.key}); @override ConsumerState<LoginScreen> createState() => _LoginScreenState(); }
class _LoginScreenState extends ConsumerState<LoginScreen> {
  final email = TextEditingController(text: 'ayush@campusone.in'); final password = TextEditingController(text: 'Password@123'); bool obscure = true;
  @override void dispose(){ email.dispose(); password.dispose(); super.dispose(); }
  @override Widget build(BuildContext context) {
    final auth = ref.watch(authControllerProvider);
    return Scaffold(body: Stack(children: [Positioned(bottom: 0, left: 0, right: 0, child: Opacity(opacity: .32, child: Image.asset('assets/images/auth_campus_lineart.png', fit: BoxFit.fitWidth))), SafeArea(child: ListView(padding: const EdgeInsets.all(24), children: [
      const SizedBox(height: 20), const Center(child: CampusLogo(size: 70)), const SizedBox(height: 18),
      const Text('Welcome back 👋', textAlign: TextAlign.center, style: TextStyle(fontSize: 29, fontWeight: FontWeight.w900)),
      const SizedBox(height: 7), const Text('Sign in to continue your campus journey', textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted)),
      const SizedBox(height: 34), TextField(controller: email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'College email', prefixIcon: Icon(Icons.mail_outline))),
      const SizedBox(height: 14), TextField(controller: password, obscureText: obscure, decoration: InputDecoration(labelText: 'Password', prefixIcon: const Icon(Icons.lock_outline), suffixIcon: IconButton(onPressed: ()=>setState(()=>obscure=!obscure), icon: Icon(obscure?Icons.visibility_outlined:Icons.visibility_off_outlined)))),
      Align(alignment: Alignment.centerRight, child: TextButton(onPressed: () => context.push('/forgot-password'), child: const Text('Forgot password?'))),
      if (auth.error != null) Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(auth.error!, style: const TextStyle(color: AppColors.danger))),
      SizedBox(height: 54, child: FilledButton(onPressed: auth.loading ? null : () async { final ok = await ref.read(authControllerProvider.notifier).login(email.text.trim(), password.text); if (ok && context.mounted) context.go('/home'); }, child: auth.loading ? const SizedBox(width: 22,height:22,child:CircularProgressIndicator(strokeWidth:2,color:Colors.white)) : const Text('Sign In'))),
      const SizedBox(height: 18), Row(children: [const Expanded(child: Divider()), Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: Text('or', style: TextStyle(color: Colors.grey.shade600))), const Expanded(child: Divider())]),
      const SizedBox(height: 18), OutlinedButton.icon(onPressed: AppConfig.googleSignInEnabled ? () => ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Google Sign-In client setup is required for this build.'))) : null, icon: const Icon(Icons.g_mobiledata, size: 28), label: Text(AppConfig.googleSignInEnabled ? 'Continue with Google' : 'Google Sign-In not configured')),
      const SizedBox(height: 18), Row(mainAxisAlignment: MainAxisAlignment.center, children: [const Text("Don't have an account? "), TextButton(onPressed: () => context.go('/register'), child: const Text('Sign up'))]),
    ]))]));
  }
}

class RegisterScreen extends ConsumerStatefulWidget { const RegisterScreen({super.key}); @override ConsumerState<RegisterScreen> createState() => _RegisterScreenState(); }
class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  final name = TextEditingController(); final email = TextEditingController(); final username = TextEditingController(); final password = TextEditingController();
  @override void dispose(){ name.dispose(); email.dispose(); username.dispose(); password.dispose(); super.dispose(); }
  @override Widget build(BuildContext context){ final auth=ref.watch(authControllerProvider); return Scaffold(appBar: AppBar(), body: ListView(padding: const EdgeInsets.fromLTRB(24,0,24,32), children:[
    const Center(child: CampusLogo(size:64)), const SizedBox(height:14), const Text('Create your account', textAlign: TextAlign.center, style: TextStyle(fontSize:28,fontWeight:FontWeight.w900)), const SizedBox(height:8), const Text('Join your campus community in seconds', textAlign: TextAlign.center, style: TextStyle(color:AppColors.muted)), const SizedBox(height:28),
    TextField(controller:name, decoration:const InputDecoration(labelText:'Full name', prefixIcon:Icon(Icons.person_outline))), const SizedBox(height:12),
    TextField(controller:email, keyboardType:TextInputType.emailAddress, decoration:const InputDecoration(labelText:'College email', prefixIcon:Icon(Icons.mail_outline))), const SizedBox(height:12),
    TextField(controller:username, decoration:const InputDecoration(labelText:'Username (optional)', prefixIcon:Icon(Icons.alternate_email))), const SizedBox(height:12),
    TextField(controller:password, obscureText:true, decoration:const InputDecoration(labelText:'Password', prefixIcon:Icon(Icons.lock_outline), helperText:'Uppercase, lowercase, number, minimum 8 characters')), const SizedBox(height:16),
    if(auth.error!=null) Text(auth.error!, style:const TextStyle(color:AppColors.danger)), const SizedBox(height:8),
    SizedBox(height:54, child:FilledButton(onPressed:auth.loading?null:() async { if(name.text.trim().length<2 || !email.text.contains('@') || password.text.length<8){ ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('Please complete all required fields.'))); return; } final ok=await ref.read(authControllerProvider.notifier).register(name.text.trim(),email.text.trim(),username.text.trim(),password.text); if(ok&&context.mounted) context.go('/home'); }, child:auth.loading?const CircularProgressIndicator(color:Colors.white):const Text('Create Account'))),
    const SizedBox(height:18), Row(mainAxisAlignment:MainAxisAlignment.center, children:[const Text('Already have an account? '), TextButton(onPressed:()=>context.go('/login'), child:const Text('Sign in'))]),
  ])); }
}

class ForgotPasswordScreen extends ConsumerStatefulWidget { const ForgotPasswordScreen({super.key}); @override ConsumerState<ForgotPasswordScreen> createState()=>_ForgotPasswordScreenState(); }
class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen>{
  final email=TextEditingController(); bool submitting=false;
  @override void dispose(){email.dispose();super.dispose();}
  Future<void> submit() async {
    final value=email.text.trim();
    if(!value.contains('@')){ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('Enter a valid email address.')));return;}
    setState(()=>submitting=true);
    try{await ref.read(authRepositoryProvider).forgotPassword(value);if(mounted)ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('If that account exists, password reset instructions have been created.')));}
    catch(e){if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(e.toString())));}
    finally{if(mounted)setState(()=>submitting=false);}
  }
  @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('Forgot password')),body:Padding(padding:const EdgeInsets.all(24),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[const Text('Reset your password',style:TextStyle(fontSize:26,fontWeight:FontWeight.w900)),const SizedBox(height:8),const Text('Enter your registered email. The backend will send a reset link when email delivery is configured.',style:TextStyle(color:AppColors.muted,height:1.5)),const SizedBox(height:24),TextField(controller:email,keyboardType:TextInputType.emailAddress,decoration:const InputDecoration(labelText:'Email',prefixIcon:Icon(Icons.mail_outline))),const SizedBox(height:16),SizedBox(width:double.infinity,height:52,child:FilledButton(onPressed:submitting?null:submit,child:submitting?const CircularProgressIndicator(color:Colors.white):const Text('Send reset link')))])));
}
