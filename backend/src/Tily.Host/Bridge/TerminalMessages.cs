using System.Text.Json.Serialization;
using Tily.Core.Activity;
using Tily.Core.Terminal;

namespace Tily.Host.Bridge;

public sealed record TerminalDevServerMessage(string Pane, string Url) : IBridgeMessage
{
    public string Type => "terminal.devServer";
}

public sealed record TerminalExitMessage(string Pane, uint Code) : IBridgeMessage
{
    public string Type => "terminal.exit";
}

public sealed record TerminalActivityResultMessage(int Request, IReadOnlyList<PaneActivityModel> Panes) : IBridgeMessage
{
    public string Type => "terminal.activityResult";
}

public sealed record TerminalPathMissingMessage(string Pane, string Path, string Fallback) : IBridgeMessage
{
    public string Type => "terminal.pathMissing";
}

public sealed record TerminalDroppedMessage(string Pane, string Text) : IBridgeMessage
{
    public string Type => "terminal.dropped";
}

public sealed record TerminalCwdMessage(string Pane, string Path) : IBridgeMessage
{
    public string Type => "terminal.cwd";
}

public sealed record ActivityStateMessage(IReadOnlyList<PaneUsageModel> Panes, IReadOnlyList<ProcessUsageModel> Host) : IBridgeMessage
{
    public string Type => "activity.state";
}

public sealed record AppClosingMessage(IReadOnlyList<PaneActivityModel> Activity) : IBridgeMessage
{
    public string Type => "app.closing";
}

public sealed record HostQuitMessage : IBridgeMessage
{
    public string Type => "host.quit";
}

[JsonSerializable(typeof(TerminalDevServerMessage))]
[JsonSerializable(typeof(TerminalExitMessage))]
[JsonSerializable(typeof(TerminalActivityResultMessage))]
[JsonSerializable(typeof(TerminalPathMissingMessage))]
[JsonSerializable(typeof(TerminalDroppedMessage))]
[JsonSerializable(typeof(TerminalCwdMessage))]
[JsonSerializable(typeof(ActivityStateMessage))]
[JsonSerializable(typeof(AppClosingMessage))]
[JsonSerializable(typeof(HostQuitMessage))]
public sealed partial class TerminalJsonContext : JsonSerializerContext;
