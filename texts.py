# -*- coding: utf-8 -*-
"""Every user-facing line lives here so the wording can change without touching logic."""

WELCOME = {
    "title": "Welcome to {server}",
    "body": "Hey {user}, you are member **#{count}** in the server.",
    "hint": "Take a look around, and if you need help, type `/help`.",
}

AUTO_REPLIES = [
    {"keys": ["السلام عليكم", "سلام عليكم"], "reply": "وعليكم السلام ورحمة الله وبركاته"},
    {"keys": ["صباح الخير"], "reply": "صباح النور"},
    {"keys": ["مساء الخير"], "reply": "مساء النور"},
    {"keys": ["قوانين", "القوانين", "rules"], "reply": "القوانين في قناة القوانين، يُرجى قراءتها قبل المشاركة."},
    {
        "keys": ["مساعدة", "help", "أوامر", "اوامر"],
        "reply": "أوامري: `/help` لقائمة الأوامر، `/serverinfo` لمعلومات السيرفر، `/members` لعدد الأعضاء، "
                 "`/userinfo` لمعلومات عضو، `/roles` للرتب المتاحة.",
    },
]

HELP_TITLE = "أوامر Blocks Bot"
HELP_DESCRIPTION = "كل الأوامر المتاحة في السيرفر."
HELP_FIELDS = [
    ("/help", "يعرض هذه القائمة."),
    ("/serverinfo", "اسم السيرفر وعدد الأعضاء وتاريخ إنشائه."),
    ("/members", "عدد الأعضاء وتوزيعهم."),
    ("/userinfo", "معلومات عضو: تاريخ الانضمام وتاريخ إنشاء الحساب والرتب."),
    ("/roles", "يعرض الرتب التي يمكنك أخذها بنفسك."),
    ("/role", "يأخذ رتبة أو يزيلها من نفسك."),
    ("/ping", "سرعة استجابة البوت."),
]

SERVERINFO_TITLE = "معلومات السيرفر"
MEMBERS_TITLE = "أعضاء السيرفر"
MEMBERS_LABELS = {"total": "الإجمالي", "humans": "الأعضاء", "bots": "البوتات", "online": "متصل الآن"}
USERINFO_TITLE = "معلومات العضو"

ROLES_TEXT = {
    "description": "اختر رتبة من القائمة لتأخذها أو تزيلها.",
    "empty": "لا توجد رتب متاحة للأخذ الذاتي حاليًا.",
    "added": "تم إعطاؤك رتبة **{role}**.",
    "removed": "تمت إزالة رتبة **{role}** منك.",
    "not_allowed": "هذه الرتبة غير متاحة للأخذ الذاتي.",
    "hierarchy": "لا أستطيع تعديل هذه الرتبة، ترتيبها أعلى من رتبتي في السيرفر.",
}

ERROR_GENERIC = "حدث خطأ أثناء تنفيذ الأمر. حاول مرة أخرى بعد قليل."
ERROR_GUILD_ONLY = "هذا الأمر يعمل داخل السيرفر فقط."
