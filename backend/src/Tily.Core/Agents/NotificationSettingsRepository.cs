using Tily.Core.Appearance;
using Tily.Core.Session;

namespace Tily.Core.Agents;

public sealed record NotificationSettingsModel(bool SystemNotification = true, string Sound = NotificationSettingsModel.DefaultSound, bool DockBounce = true, bool NotifyDone = true, string DoneSound = NotificationSettingsModel.DefaultDoneSound)
{
    public AttentionEffectModel DoneEffect { get; init; } = AttentionEffectModel.DefaultDone;
    public AttentionEffectModel WaitingEffect { get; init; } = AttentionEffectModel.DefaultWaiting;

    public const string NoSound = "none";
    public const string DefaultSound = "Glass";
    public const string DefaultDoneSound = "Hero";
    public static readonly IReadOnlyList<string> Sounds = [NoSound, "Basso", "Blow", "Bottle", "Frog", "Funk", DefaultSound, DefaultDoneSound, "Morse", "Ping", "Pop", "Purr", "Sosumi", "Submarine", "Tink"];
    public static readonly NotificationSettingsModel Default = new(true, DefaultSound, true);

    public static readonly IReadOnlyList<string> SoundFileExtensions = [".aiff", ".aif", ".wav", ".mp3"];

    public bool UsesFile => IsSoundFilePath(Sound);

    public static bool IsSoundFilePath(string sound) =>
        Path.IsPathFullyQualified(sound) && SoundFileExtensions.Contains(Path.GetExtension(sound), StringComparer.OrdinalIgnoreCase);

    public NotificationSettingsModel Normalized() => this with
    {
        Sound = NormalizedSound(Sound, DefaultSound),
        DoneSound = NormalizedSound(DoneSound, DefaultDoneSound),
        DoneEffect = (DoneEffect ?? AttentionEffectModel.DefaultDone).Normalized(AttentionEffectModel.DefaultDone),
        WaitingEffect = (WaitingEffect ?? AttentionEffectModel.DefaultWaiting).Normalized(AttentionEffectModel.DefaultWaiting)
    };

    private static string NormalizedSound(string? sound, string fallback)
    {
        var trimmed = sound?.Trim() ?? string.Empty;
        var alias = Sounds.FirstOrDefault(known => string.Equals(known, trimmed, StringComparison.OrdinalIgnoreCase));
        return alias ?? (IsSoundFilePath(trimmed) ? trimmed : fallback);
    }
}

public sealed record AttentionEffectModel(bool Enabled, string Effect, string Color)
{
    public static readonly IReadOnlyList<string> Effects = ["pulse", "wave", "banner", "rays", "orbit", "laser", "flash", "glitch", "shake", "confetti", "fireworks", "matrix", "warp", "ring", "pill"];
    public static readonly AttentionEffectModel DefaultDone = new(false, "ring", "#63e6be");
    public static readonly AttentionEffectModel DefaultWaiting = new(false, "pulse", "#ffb340");

    public AttentionEffectModel Normalized(AttentionEffectModel fallback) => this with
    {
        Effect = Effects.FirstOrDefault(known => string.Equals(known, Effect?.Trim(), StringComparison.OrdinalIgnoreCase)) ?? fallback.Effect,
        Color = HexColor.Normalize(Color) ?? fallback.Color
    };
}

public sealed class NotificationSettingsRepository
{
    public const string FileName = "notifications.json";

    private readonly JsonSettingsFile<NotificationSettingsModel> _file;

    public NotificationSettingsRepository(string directory) => _file = new JsonSettingsFile<NotificationSettingsModel>(directory, FileName, NotificationSettingsModel.Default, loaded: settings => settings.Normalized(), saved: settings => settings.Normalized());

    public string FilePath => _file.FilePath;

    public NotificationSettingsModel Load() => _file.Load();

    public void Save(NotificationSettingsModel settings) => _file.Save(settings);
}
