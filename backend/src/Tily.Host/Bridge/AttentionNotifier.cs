using Tily.Core.Agents;

namespace Tily.Host.Bridge;

public sealed class AttentionNotifier
{
    private readonly Action<IBridgeMessage> _sendToShell;

    public AttentionNotifier(Action<IBridgeMessage> sendToShell) => _sendToShell = sendToShell;

    public bool WindowActive { get; set; } = true;

    public void Notify(string paneId, IEnumerable<string?> lines, string sound, NotificationSettingsModel settings, bool force)
    {
        if (WindowActive && !force)
        {
            return;
        }

        _sendToShell(new HostNotifyMessage(
            Pane: paneId,
            Lines: lines.Where(line => !string.IsNullOrWhiteSpace(line)).Select(line => line!).ToList(),
            Sound: sound == NotificationSettingsModel.NoSound ? null : sound,
            Bounce: settings.DockBounce,
            Toast: settings.SystemNotification));
    }

    public void FlashWhenInactive(NotificationSettingsModel settings)
    {
        if (!WindowActive && settings.DockBounce)
        {
            _sendToShell(new HostBounceMessage());
        }
    }
}
