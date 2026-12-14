package ec.micampus.inicio;

import static android.R.color.*;
import android.content.Context;
import android.content.res.Resources;
import android.graphics.Color;
import android.os.Build;
import java.util.Locale;
import org.json.JSONObject;
import java.util.LinkedHashMap;
import java.util.Map;

/** One source of colors for the Android insets and the local WebView. */
final class CampusColors {
    final int background, navigation;
    final String css;
    private CampusColors(int bg, int nav, String values) {
        background=bg; navigation=nav; css=values;
    }
    static CampusColors of(Context ctx, boolean dark) {
        if (Build.VERSION.SDK_INT >= 31) {
            try { return systemPalette(ctx, dark); }
            catch (Resources.NotFoundException ignored) { /* OEM palette unavailable */ }
        }
        return new CampusColors(Color.parseColor(dark?"#101f20":"#f8faf5"),
                Color.parseColor(dark?"#192f2b":"#e9f1eb"), "{}");
    }
    @android.annotation.TargetApi(31)
    private static CampusColors systemPalette(Context c, boolean night) {
        int bg=c.getColor(night?system_neutral1_900:system_neutral1_10);
        int nav=c.getColor(night?system_neutral2_800:system_neutral2_50);
        Map<String,String> p=new LinkedHashMap<>();
        p.put("page",hex(bg));
        p.put("rail",hex(nav));
        p.put("card",hex(c.getColor(night?system_neutral1_800:system_neutral1_0)));
        p.put("ink",hex(c.getColor(night?system_neutral1_50:system_neutral1_900)));
        p.put("second",hex(c.getColor(night?system_neutral2_200:system_neutral2_700)));
        p.put("accent",hex(c.getColor(night?system_accent1_100:system_accent1_700)));
        p.put("btn",hex(c.getColor(night?system_accent1_900:system_accent1_0)));
        p.put("brand",hex(c.getColor(system_accent1_700)));
        p.put("pale",hex(c.getColor(night?system_accent1_800:system_accent1_50)));
        p.put("tray",hex(c.getColor(night?system_accent2_700:system_accent2_100)));
        p.put("line",hex(c.getColor(night?system_neutral2_600:system_neutral2_200)));
        p.put("light",hex(nav));
        p.put("heroStart",hex(c.getColor(system_accent1_800)));
        p.put("heroEnd",hex(c.getColor(system_accent1_600)));
        p.put("heroText",hex(c.getColor(system_accent1_0)));
        p.put("sky",hex(c.getColor(night?system_accent2_700:system_accent2_100)));
        p.put("outer",hex(nav));
        return new CampusColors(bg,nav,new JSONObject(p).toString());
    }
    private static String hex(int rgb) {
        return String.format(Locale.ROOT, "#%06x",rgb & 0xffffff);
    }
}
