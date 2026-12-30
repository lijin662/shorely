import unittest
from collect import parse_list


class ListTest(unittest.TestCase):
    def test_filter(self):
        card = '<a class="article_item_wrap" href="/news/123.html"><b class="title">招聘公告</b><i class="time">2026年1月2日</i></a>'
        raw = card + card.replace('公告', '预测') + card.replace('/news', 'https://example.org/news')
        rows = parse_list(raw.encode(), '上海', '事业单位')
        self.assertEqual([(r['id'], r['published']) for r in rows], [('gwy-123', '2026-01-02')])

    def test_missing_list(self):
        with self.assertRaises(ValueError):
            parse_list(b'', '上海', '事业单位')
