'use strict';

// Every user-facing line lives here so the wording can be changed without touching the logic.
module.exports = {
  welcome: {
    title: 'Welcome to {server}',
    body: 'Hey {user}, you are member **#{count}** in the server.',
    hint: 'Take a look around, and if you need help, type `/help`.',
  },
  autoReplies: [
    {
      keys: ['السلام عليكم', 'سلام عليكم'],
      reply: 'وعليكم السلام ورحمة الله وبركاته',
    },
    {
      keys: ['صباح الخير'],
      reply: 'صباح النور',
    },
    {
      keys: ['مساء الخير'],
      reply: 'مساء النور',
    },
    {
      keys: ['قوانين', 'القوانين', 'rules'],
      reply: 'القوانين في قناة القوانين، يُرجى قراءتها قبل المشاركة.',
    },
    {
      keys: ['مساعدة', 'help', 'أوامر', 'اوامر'],
      reply: 'أوامري: `/help` لقائمة الأوامر، `/serverinfo` لمعلومات السيرفر، `/members` لعدد الأعضاء، `/userinfo` لمعلومات عضو، `/roles` للرتب المتاحة.',
    },
  ],
  commands: {
    help: {
      title: 'أوامر Blocks Bot',
      description: 'كل الأوامر المتاحة في السيرفر.',
      fields: [
        { name: '/help', value: 'يعرض هذه القائمة.' },
        { name: '/serverinfo', value: 'اسم السيرفر وعدد الأعضاء وتاريخ إنشائه.' },
        { name: '/members', value: 'عدد الأعضاء وتوزيعهم.' },
        { name: '/userinfo', value: 'معلومات عضو: تاريخ الانضمام وتاريخ إنشاء الحساب والرتب.' },
        { name: '/roles', value: 'يعرض الرتب التي يمكنك أخذها بنفسك.' },
        { name: '/role', value: 'يأخذ رتبة أو يزيلها من نفسك.' },
        { name: '/ping', value: 'سرعة استجابة البوت.' },
      ],
    },
    serverinfo: { title: 'معلومات السيرفر' },
    members: {
      title: 'أعضاء السيرفر',
      total: 'الإجمالي',
      humans: 'الأعضاء',
      bots: 'البوتات',
      online: 'متصل الآن',
    },
    userinfo: { title: 'معلومات العضو' },
    roles: {
      title: 'الرتب المتاحة',
      description: 'اختر رتبة من القائمة لتأخذها أو تزيلها.',
      empty: 'لا توجد رتب متاحة للأخذ الذاتي حاليًا.',
      added: 'تم إعطاؤك رتبة **{role}**.',
      removed: 'تمت إزالة رتبة **{role}** منك.',
      notAllowed: 'هذه الرتبة غير متاحة للأخذ الذاتي.',
      hierarchy: 'لا أستطيع تعديل هذه الرتبة، ترتيبها أعلى من رتبتي في السيرفر.',
    },
    errors: {
      generic: 'حدث خطأ أثناء تنفيذ الأمر. حاول مرة أخرى بعد قليل.',
      guildOnly: 'هذا الأمر يعمل داخل السيرفر فقط.',
    },
  },
};
