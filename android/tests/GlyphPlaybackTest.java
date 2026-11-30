import com.stick.pet.glyph.GlyphFrames;
import com.stick.pet.glyph.GlyphPlayback;

public final class GlyphPlaybackTest {
    private static void check(boolean condition, String name) {
        if (!condition) throw new AssertionError(name);
    }
    public static void main(String[] args) {
        check(GlyphPlayback.choose("auto", 21, 59).equals("idle"), "antes de dormir");
        check(GlyphPlayback.choose("auto", 22, 0).equals("sleep"), "22:00");
        check(GlyphPlayback.choose("auto", 6, 59).equals("sleep"), "06:59");
        check(GlyphPlayback.choose("auto", 7, 0).equals("walk"), "07:00");
        check(GlyphPlayback.choose("idle", 23, 0).equals("idle"), "orden manual");
        check(!GlyphPlayback.isMode("unknown"), "acción no soportada");
        GlyphPlayback playback = new GlyphPlayback();
        check(playback.start("walk", 12, 0, 0), "primera ráfaga");
        check(playback.running(3999) && !playback.running(4000), "límite exacto 4s");
        check(!playback.start("walk", 12, 0, 9999), "evento duplicado");
        check(playback.start("sleep", 22, 0, 10000), "nuevo evento");
        check(java.util.Arrays.equals(playback.frame(14000), GlyphFrames.render("sleep", 0)), "sueño retenido");
        playback.stop();
        check(!playback.running(14000), "desconexión");
        check(playback.start("idle", 12, 0, 14001), "reconexión");
        for (String action : new String[]{"idle", "walk", "sleep"}) {
            int length = action.equals("walk") ? 16 : 8;
            for (int i = 0; i < length; i++) {
                StringBuilder bits = new StringBuilder();
                for (int value : GlyphFrames.render(action, i * 125L)) {
                    check(value == 0 || value == 180, "intensidad válida");
                    bits.append(value == 0 ? '0' : '1');
                }
                System.out.println(action + ":" + i + ":" + bits);
            }
        }
    }
}
