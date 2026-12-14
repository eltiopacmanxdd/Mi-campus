package ec.micampus.inicio;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;

/** The WebView renders packaged content only. Moodle returns calendar data, never a web page. */
public final class MainActivity extends Activity {
    private WebView page;
    private FrameLayout root;
    private ValueCallback<Uri[]> picker;
    private boolean testAfterGrant;
    private final String origin="https://micampus.invalid/";

    private byte[] assetBytes(String file) throws IOException {
        try(InputStream in=getAssets().open(file)){return read(in,6000000);}
    }
    static byte[] read(InputStream in,int max) throws IOException {
        ByteArrayOutputStream out=new ByteArrayOutputStream();
        byte[] buf=new byte[16384];
        for(int n;(n=in.read(buf))!=-1;){
            if(out.size()+n>max)throw new IOException("size");
            out.write(buf,0,n);
        }
        return out.toByteArray();
    }
    private String text(String f) throws IOException {
        return new String(assetBytes(f),StandardCharsets.UTF_8);
    }
    private void js(String script){
        runOnUiThread(()->{if(!isDestroyed()&&page!=null)page.evaluateJavascript(script,null);});
    }
    private boolean night(){
        return (getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
    }
    @SuppressWarnings("deprecation")
    private void edge(boolean dark, boolean nav){
        Window w=getWindow();
        CampusColors palette=CampusColors.of(this,dark);
        int top=palette.background;
        int bottom=nav?palette.navigation:top;
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{top,top,bottom,bottom}));
        page.setBackgroundColor(top);
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController controller=w.getInsetsController();
            int mask=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if(controller!=null)controller.setSystemBarsAppearance(dark?0:mask,mask);
        } else {
            w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|
                View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE|
                (dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR));
        }
    }
    @SuppressWarnings("deprecation")
    private void configureWindow(){
        Window w=getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if(Build.VERSION.SDK_INT>=29){
            w.setNavigationBarContrastEnforced(false);w.setStatusBarContrastEnforced(false);
        }
        if(Build.VERSION.SDK_INT>=30)w.setDecorFitsSystemWindows(false);
        root.setOnApplyWindowInsetsListener((view,ins)->{
            if(Build.VERSION.SDK_INT>=30){
                android.graphics.Insets a=ins.getInsets(WindowInsets.Type.systemBars()|
                  WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                view.setPadding(a.left,a.top,a.right,a.bottom);
                return WindowInsets.CONSUMED;
            }
            view.setPadding(ins.getSystemWindowInsetLeft(),ins.getSystemWindowInsetTop(),
                    ins.getSystemWindowInsetRight(),ins.getSystemWindowInsetBottom());
            return ins.consumeSystemWindowInsets();
        });
        edge(night(),false);
        root.requestApplyInsets();
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        root=new FrameLayout(this);page=new WebView(this);
        root.addView(page,new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);configureWindow();
        WebSettings cfg=page.getSettings();
        cfg.setJavaScriptEnabled(true);cfg.setDomStorageEnabled(true);
        cfg.setAllowFileAccess(false);cfg.setAllowContentAccess(false);
        cfg.setBlockNetworkLoads(true);
        cfg.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if(Build.VERSION.SDK_INT>=33)cfg.setAlgorithmicDarkeningAllowed(false);
        page.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public boolean shouldOverrideUrlLoading(WebView v,String u){return true;}
        });
        page.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams options){
                if(picker!=null)picker.onReceiveValue(null);
                picker=cb;
                String chosen=android.text.TextUtils.join(",",options.getAcceptTypes());
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType(chosen.equals("image/*")?"image/*":"*/*");
                try{startActivityForResult(pick,23);}catch(ActivityNotFoundException ex){picker=null;cb.onReceiveValue(null);}
                return true;
            }
            @Override public boolean onJsConfirm(WebView v,String url,String message,JsResult result){
                new AlertDialog.Builder(MainActivity.this).setTitle("Fecha de nacimiento").setMessage(message)
                    .setNegativeButton("Volver",(d,i)->result.cancel()).setPositiveButton("Guardar",(d,i)->result.confirm())
                    .setOnCancelListener(d->result.cancel()).show();return true;
            }
        });
        page.addJavascriptInterface(new Device(),"CampusDevice");
        try{
            String html=text("index.html")
                .replace("<link rel=\"stylesheet\" href=\"campus.css\">","<style>"+text("campus.css")+"</style>")
                .replace("<script src=\"calendar.js\"></script>","<script>"+text("calendar.js")+"</script>")
                .replace("<script src=\"campus.js\"></script>","<script>"+text("campus.js")+"</script>");
            page.loadDataWithBaseURL(origin,html,"text/html","UTF-8",null);
        }catch(IOException e){throw new IllegalStateException(e);}
    }
    @Override protected void onResume(){
        super.onResume();
        if(page!=null)js("if(window.systemMode)window.systemMode()");
    }
    @Override public void onConfigurationChanged(Configuration c){
        super.onConfigurationChanged(c);
        js("if(window.systemMode)window.systemMode("+night()+")");
        root.requestApplyInsets();
    }
    @Override protected void onActivityResult(int req,int res,Intent data){
        super.onActivityResult(req,res,data);
        if(req==24 && res==RESULT_OK){
            Object raw=data==null?null:data.getParcelableExtra("data");
            String pic="";
            if(raw instanceof android.graphics.Bitmap){
                android.graphics.Bitmap image=(android.graphics.Bitmap)raw;
                int d=Math.min(image.getWidth(),image.getHeight());
                android.graphics.Bitmap crop=android.graphics.Bitmap.createBitmap(image,(image.getWidth()-d)/2,(image.getHeight()-d)/2,d,d);
                ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                android.graphics.Bitmap.createScaledBitmap(crop,Math.min(d,320),Math.min(d,320),true).compress(android.graphics.Bitmap.CompressFormat.JPEG,88,bytes);
                pic=Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP);
            }
            js("if(window.profileCamera)window.profileCamera('"+pic+"')");
        }
        if(req==23 && picker!=null){
            Uri u=res==RESULT_OK&&data!=null?data.getData():null;
            picker.onReceiveValue(u!=null&&"content".equals(u.getScheme())?new Uri[]{u}:null);picker=null;
        }
    }
    @Override public void onBackPressed(){
        page.evaluateJavascript("!!(window.campusBack && window.campusBack())",ok->{if(!"true".equals(ok))finish();});
    }
    @Override protected void onDestroy(){
        if(picker!=null)picker.onReceiveValue(null);
        root.removeView(page);page.removeJavascriptInterface("CampusDevice");page.destroy();page=null;
        super.onDestroy();
    }
    private boolean permission(){
        return getSystemService(NotificationManager.class).areNotificationsEnabled();
    }
    private void goSettings(){
        Intent i=new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
        i.putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName());
        try{startActivity(i);}catch(ActivityNotFoundException ex){startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));}
    }
    @Override public void onRequestPermissionsResult(int req,String[] p,int[] result){
        super.onRequestPermissionsResult(req,p,result);
        if(req==31){
            boolean ok=result.length>0&&result[0]==PackageManager.PERMISSION_GRANTED;
            if(ok&&testAfterGrant)Reminders.test(this);
            js("if(window.onPermission)window.onPermission("+ok+")");
        }
    }
    public final class Device {
        @JavascriptInterface public void camera(){
            runOnUiThread(()->{
                try{startActivityForResult(new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE),24);}
                catch(ActivityNotFoundException|SecurityException ex){js("if(window.profileCamera)window.profileCamera('')");}
            });
        }
        @JavascriptInterface public String palette(boolean dark){
            return CampusColors.of(MainActivity.this,dark).css;
        }
        // No data from the profile or the calendar is appended to an external URL.
        @JavascriptInterface public void resource(String url){
            if (!"https://www.uce.edu.ec/web/sib/home".equals(url)
                && !"https://www.microsoft.com/es-es/education/products/office".equals(url)
                && !"https://education.github.com/pack".equals(url)) return;
            runOnUiThread(()->{
                if(isDestroyed())return;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url))
                        .addCategory(Intent.CATEGORY_BROWSABLE));
                } catch(ActivityNotFoundException | SecurityException e) {
                    js("if(window.resourceError)window.resourceError()");
                }
            });
        }
        @JavascriptInterface public boolean isNight(){return night();}
        @JavascriptInterface public void appearance(boolean dark,boolean nav){
            runOnUiThread(()->{if(!isDestroyed())edge(dark,nav);});
        }
        @JavascriptInterface public String asset(String key){
            if(!key.matches("core|wasm|model|worker"))return "";
            try{return Base64.encodeToString(assetBytes(key+".bin"),Base64.NO_WRAP);}
            catch(IOException e){return "";}
        }
        @JavascriptInterface public boolean allowed(){return permission();}
        @JavascriptInterface public void authorize(boolean test){
            runOnUiThread(()->{
                if(isDestroyed())return;
                if(permission()){if(test)Reminders.test(MainActivity.this);return;}
                if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
                    testAfterGrant=test;
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},31);
                }else goSettings();
            });
        }
        @JavascriptInterface public void openNotifications(){runOnUiThread(()->goSettings());}
        @JavascriptInterface public void plan(String data){
            if(data.length()<1000000)Reminders.save(getApplicationContext(),data);
        }
        @JavascriptInterface public void calendar(String url,int id){
            new Thread(()->{
                String payload="";
                try{payload=Base64.encodeToString(fetch(url),Base64.NO_WRAP);}catch(Exception ignored){}
                js("if(window.calendarResult)window.calendarResult("+id+",'"+payload+"')");
            },"Moodle").start();
        }
    }
    // One-shot HTTPS export. No password, cookies, redirects, logging or saved tokens.
    private static byte[] fetch(String input) throws Exception{
        if(input.length()>4096)throw new IOException();
        URI uri=new URI(input);
        String host=uri.getHost();
        if(!"https".equalsIgnoreCase(uri.getScheme())||host==null||!host.contains(".")||
           uri.getUserInfo()!=null||uri.getFragment()!=null||uri.getQuery()==null||
           (uri.getPort()!=-1&&uri.getPort()!=443)||
           !uri.getPath().matches(".*/calendar/export(_execute)?[.]php"))throw new IOException();
        for(InetAddress addr:InetAddress.getAllByName(host)){
            if(addr.isLoopbackAddress()||addr.isSiteLocalAddress()||addr.isLinkLocalAddress()||
               addr.isAnyLocalAddress()||addr.isMulticastAddress())throw new IOException();
        }
        HttpsURLConnection c=(HttpsURLConnection)uri.toURL().openConnection();
        c.setUseCaches(false);c.setInstanceFollowRedirects(false);
        c.setConnectTimeout(12000);c.setReadTimeout(18000);
        c.setRequestProperty("Accept","text/calendar, application/octet-stream");
        try{
            if(c.getResponseCode()!=200)throw new IOException();
            try(InputStream in=c.getInputStream()){return read(in,2097152);}
        }finally{c.disconnect();}
    }
}
