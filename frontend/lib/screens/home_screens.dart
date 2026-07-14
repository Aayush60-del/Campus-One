import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../core/theme/app_theme.dart';
import '../data/models/models.dart';
import '../state/providers.dart';
import '../widgets/common_widgets.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});
  @override Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).user;
    final profile = ref.watch(profileProvider).valueOrNull;
    final lostItems = ref.watch(lostFoundProvider).valueOrNull ?? const <LostFoundItem>[];
    final listings = ref.watch(marketplaceProvider).valueOrNull ?? const <MarketplaceListing>[];
    final events = ref.watch(eventsProvider).valueOrNull ?? const <CampusEvent>[];
    if (user == null) return const Center(child: CircularProgressIndicator());
    final quick = [
      ('Lost & Found', Icons.search_rounded, '/lost-found'), ('Marketplace', Icons.shopping_bag_outlined, '/marketplace'),
      ('Events', Icons.calendar_month_outlined, '/events'), ('Chat', Icons.chat_bubble_outline, '/chats'),
    ];
    return ListView(padding: const EdgeInsets.fromLTRB(20,18,20,28), children: [
      Row(children: [Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('Hi, ${user.fullName.split(' ').first} 👋', style: const TextStyle(fontSize:26,fontWeight:FontWeight.w900)), const SizedBox(height:3), Text(profile == null || profile.collegeName.isEmpty?'Your Campus':profile.collegeName, style:const TextStyle(color:AppColors.muted))])), IconButton.filledTonal(onPressed:()=>context.push('/notifications'), icon:const Icon(Icons.notifications_none_rounded)), const SizedBox(width:8), GestureDetector(onTap:()=>context.go('/profile'), child:AppAvatar(name:user.fullName,imageUrl:user.avatarUrl))]),
      const SizedBox(height:20), SearchField(onSubmitted: (value) { if (value.trim().isNotEmpty) context.push('/search?q=${Uri.encodeComponent(value.trim())}'); }), const SizedBox(height:18),
      ClipRRect(borderRadius:BorderRadius.circular(24),child:Image.asset('assets/images/home_hero_banner.png',height:210,width:double.infinity,fit:BoxFit.cover)),
      const SizedBox(height:24), SectionTitle('Quick Access',action:'View All',onAction:()=>context.go('/explore')), const SizedBox(height:10),
      GridView.count(crossAxisCount:4,shrinkWrap:true,physics:const NeverScrollableScrollPhysics(),crossAxisSpacing:10,mainAxisSpacing:10,childAspectRatio:.82,children:quick.map((q)=>InkWell(onTap:()=>context.push(q.$3),borderRadius:BorderRadius.circular(18),child:Container(padding:const EdgeInsets.all(10),decoration:BoxDecoration(color:Colors.white,borderRadius:BorderRadius.circular(18),border:Border.all(color:AppColors.border)),child:Column(mainAxisAlignment:MainAxisAlignment.center,children:[Container(width:44,height:44,decoration:BoxDecoration(color:AppColors.lavender,borderRadius:BorderRadius.circular(14)),child:Icon(q.$2,color:AppColors.purple)),const SizedBox(height:9),Text(q.$1,textAlign:TextAlign.center,style:const TextStyle(fontSize:12,fontWeight:FontWeight.w700))])))).toList()),
      const SizedBox(height:24), const SectionTitle('Recent Activity'), const SizedBox(height:10),
      if (lostItems.isNotEmpty) _ActivityTile(label:'Lost Item',title:lostItems.first.title,subtitle:lostItems.first.locationName,icon:Icons.headphones,route:'/lost-found'),
      if (listings.isNotEmpty) ...[const SizedBox(height:10), _ActivityTile(label:'Marketplace',title:listings.first.title,subtitle:'₹${listings.first.price.toStringAsFixed(0)}',icon:Icons.menu_book_rounded,route:'/marketplace')],
      if (events.isNotEmpty) ...[const SizedBox(height:10), _ActivityTile(label:'Event',title:events.first.title,subtitle:events.first.venue,icon:Icons.celebration_outlined,route:'/events')],
      if (lostItems.isEmpty && listings.isEmpty && events.isEmpty) const EmptyState(icon: Icons.inbox_outlined, title: 'No recent activity', subtitle: 'Campus activity will appear here.'),
      const SizedBox(height:24), const SectionTitle('Campus Resources'), const SizedBox(height:10),
      GridView.count(crossAxisCount:2,shrinkWrap:true,physics:const NeverScrollableScrollPhysics(),crossAxisSpacing:12,mainAxisSpacing:12,childAspectRatio:2.3,children:[_ResourceCard('Notes',Icons.note_alt_outlined,'/notes'),_ResourceCard('PYQ',Icons.history_edu_outlined,'/pyq'),_ResourceCard('Clubs',Icons.groups_outlined,'/clubs'),_ResourceCard('Campus Map',Icons.map_outlined,'/campus-map')]),
    ]);
  }
}
class _ActivityTile extends StatelessWidget{final String label,title,subtitle,route;final IconData icon;const _ActivityTile({required this.label,required this.title,required this.subtitle,required this.icon,required this.route});@override Widget build(BuildContext context)=>Card(child:ListTile(onTap:()=>context.push(route),contentPadding:const EdgeInsets.all(12),leading:Thumbnail(icon:icon,size:64),title:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Pill(label),const SizedBox(height:7),Text(title,style:const TextStyle(fontWeight:FontWeight.w800))]),subtitle:Padding(padding:const EdgeInsets.only(top:4),child:Text(subtitle)),trailing:const Icon(Icons.chevron_right_rounded)));}
class _ResourceCard extends StatelessWidget{final String title,route;final IconData icon;const _ResourceCard(this.title,this.icon,this.route);@override Widget build(BuildContext context)=>InkWell(onTap:()=>context.push(route),borderRadius:BorderRadius.circular(18),child:Container(padding:const EdgeInsets.symmetric(horizontal:16),decoration:BoxDecoration(color:Colors.white,borderRadius:BorderRadius.circular(18),border:Border.all(color:AppColors.border)),child:Row(children:[Icon(icon,color:AppColors.purple),const SizedBox(width:10),Expanded(child:Text(title,style:const TextStyle(fontWeight:FontWeight.w800))),const Icon(Icons.chevron_right,size:18)])));}

class ExploreScreen extends StatelessWidget {
  const ExploreScreen({super.key});
  @override Widget build(BuildContext context){ final items=[('Marketplace',Icons.shopping_bag_outlined,'Buy and sell within your campus','/marketplace'),('Lost & Found',Icons.find_in_page_outlined,'Find lost items or help return them','/lost-found'),('Events',Icons.event_outlined,'Discover what is happening on campus','/events'),('Notes Sharing',Icons.note_alt_outlined,'Community notes and study material','/notes'),('Previous Year Papers',Icons.history_edu_outlined,'Browse PYQs by branch and semester','/pyq'),('Clubs & Societies',Icons.groups_outlined,'Explore communities and activities','/clubs'),('Campus Map',Icons.map_outlined,'Find blocks, labs and services','/campus-map')]; return ListView(padding:const EdgeInsets.all(20),children:[const Text('Explore CampusOne',style:TextStyle(fontSize:28,fontWeight:FontWeight.w900)),const SizedBox(height:8),const Text('Everything around your campus, in one place.',style:TextStyle(color:AppColors.muted)),const SizedBox(height:20),...items.map((e)=>Padding(padding:const EdgeInsets.only(bottom:12),child:Card(child:ListTile(onTap:()=>context.push(e.$4),contentPadding:const EdgeInsets.all(16),leading:Container(width:52,height:52,decoration:BoxDecoration(color:AppColors.lavender,borderRadius:BorderRadius.circular(16)),child:Icon(e.$2,color:AppColors.purple)),title:Text(e.$1,style:const TextStyle(fontWeight:FontWeight.w800)),subtitle:Padding(padding:const EdgeInsets.only(top:5),child:Text(e.$3)),trailing:const Icon(Icons.chevron_right)))))]); }
}

class SavedScreen extends ConsumerWidget {
  const SavedScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final asyncItems = ref.watch(savedItemsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Saved Items')),
      body: asyncItems.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => ErrorState(
          error: error,
          retry: () => ref.invalidate(savedItemsProvider),
        ),
        data: (items) => items.isEmpty
            ? const EmptyState(
                icon: Icons.bookmark_border,
                title: 'Nothing saved yet',
                subtitle: 'Saved listings, items and events will appear here.',
              )
            : ListView(
                padding: const EdgeInsets.all(20),
                children: items.map((item) {
                  if (item is MarketplaceListing) {
                    return ListTile(
                      leading: const Thumbnail(
                        icon: Icons.shopping_bag_outlined,
                        size: 58,
                      ),
                      title: Text(item.title),
                      subtitle: Text('₹${item.price.toStringAsFixed(0)}'),
                    );
                  }
                  if (item is LostFoundItem) {
                    return ListTile(
                      leading: const Thumbnail(icon: Icons.search, size: 58),
                      title: Text(item.title),
                      subtitle: Text(item.locationName),
                    );
                  }
                  if (item is CampusEvent) {
                    return ListTile(
                      leading: const Thumbnail(icon: Icons.event, size: 58),
                      title: Text(item.title),
                      subtitle: Text(item.venue),
                    );
                  }
                  return const SizedBox.shrink();
                }).toList(),
              ),
      ),
    );
  }
}
