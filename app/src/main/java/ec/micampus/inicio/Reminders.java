package ec.micampus.inicio;

import android.app.*;
import android.content.*;
import org.json.*;
import java.time.*;

public class Reminders extends BroadcastReceiver {
    private static final String CHANNEL="agenda-v1";
    private static final String ALARM="ec.micampus.inicio.REMIND";
    private static final int FLAGS=PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT;
    private static SharedPreferences store(Context c){return c.getSharedPreferences("avisos",Context.MODE_PRIVATE);}
    private static PendingIntent pending(Context c){
        return PendingIntent.getBroadcast(c,42,new Intent(c,Reminders.class).setAction(ALARM),FLAGS);
    }
    public static synchronized void save(Context c,String data){
        store(c).edit().putString("plan",data).apply();schedule(c,false);
    }
    public static void test(Context c){
        send(c,4,"Mi campus","Todo listo. Los avisos están activados.");
    }
    private static void send(Context c,int id,String title,String description){
        NotificationManager mgr=c.getSystemService(NotificationManager.class);
        if(!mgr.areNotificationsEnabled())return;
        mgr.createNotificationChannel(new NotificationChannel(CHANNEL,"Clases y tareas",NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent open=PendingIntent.getActivity(c,0,new Intent(c,MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP),FLAGS);
        Notification n=new Notification.Builder(c,CHANNEL)
            .setSmallIcon(android.R.drawable.ic_popup_reminder)
            .setContentTitle(title).setContentText(description)
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setContentIntent(open).setAutoCancel(true).build();
        try{mgr.notify(id,n);}catch(SecurityException ignored){}
    }
    private static synchronized void schedule(Context c,boolean deliver){
        AlarmManager alarm=c.getSystemService(AlarmManager.class);
        SharedPreferences prefs=store(c);
        long now=System.currentTimeMillis(),previous=prefs.getLong("next",0),next=Long.MAX_VALUE;
        ZoneId zone=ZoneId.systemDefault(); LocalDate today=LocalDate.now(zone);
        try{
            JSONObject plan=new JSONObject(prefs.getString("plan","{}"));
            for(String kind:new String[]{"classes","tasks"}){
                boolean weekly=kind.equals("classes");
                JSONArray list=plan.optJSONArray(kind);if(list==null)continue;
                for(int i=0;i<list.length();i++){
                    JSONArray a=list.getJSONArray(i);
                    LocalTime t=LocalTime.parse(a.getString(2));
                    LocalDate date=weekly?today.plusDays((a.getInt(1)-today.getDayOfWeek().getValue()+7)%7):LocalDate.parse(a.getString(1));
                    long due=ZonedDateTime.of(date,t,zone).toInstant().toEpochMilli();
                    long advance=weekly?900000L:3600000L;
                    long at=due-advance;
                    if(deliver&&previous>0&&at>=previous&&at<=now&&due>now)
                        send(c,(kind+i).hashCode(),weekly?"Clase a las "+t:"Entrega a las "+t,a.getString(0));
                    if(weekly&&at<=now)at=ZonedDateTime.of(date.plusWeeks(1),t,zone).toInstant().toEpochMilli()-advance;
                    if(at>now)next=Math.min(next,at);
                }
            }
        }catch(JSONException|DateTimeException ignored){}
        PendingIntent target=pending(c);
        alarm.cancel(target);
        prefs.edit().putLong("next",next).apply();
        if(next<Long.MAX_VALUE)alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next,target);
    }
    @Override public void onReceive(Context c,Intent event){schedule(c,ALARM.equals(event.getAction()));}
}
