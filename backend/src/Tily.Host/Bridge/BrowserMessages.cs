using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using Tily.Core.Browser;

namespace Tily.Host.Bridge;

public sealed record HostBrowserMessage(long Id, string Operation, string Pane, JsonObject? Arguments) : IBridgeMessage
{
    public string Type => "host.browser";
}

public sealed record BrowserReplyMessage(int Request, SerializedJson Result) : IBridgeMessage
{
    public string Type => "browser.reply";
}

public sealed record BrowserFailedMessage(string Pane, string Message) : IBridgeMessage
{
    public string Type => "browser.failed";
}

internal sealed record BrowserStateMessage(BrowserStateModel State) : IBridgeMessage
{
    public string Type => "browser.state";
}

public sealed record BrowserNewPaneMessage(string Pane, string Url) : IBridgeMessage
{
    public string Type => "browser.newPane";
}

public sealed record BrowserFocusedMessage(string Pane) : IBridgeMessage
{
    public string Type => "browser.focused";
}

public sealed record BrowserKeyMessage(string Pane, JsonElement Key) : IBridgeMessage
{
    public string Type => "browser.key";
}

internal sealed record BrowserImageModel(string Image);

[JsonSerializable(typeof(BrowserCommandModel))]
[JsonSerializable(typeof(HostBrowserMessage))]
[JsonSerializable(typeof(BrowserReplyMessage))]
[JsonSerializable(typeof(BrowserFailedMessage))]
[JsonSerializable(typeof(BrowserStateMessage))]
[JsonSerializable(typeof(BrowserNewPaneMessage))]
[JsonSerializable(typeof(BrowserFocusedMessage))]
[JsonSerializable(typeof(BrowserKeyMessage))]
[JsonSerializable(typeof(BrowserImageModel))]
[JsonSerializable(typeof(BrowserNavigationModel))]
[JsonSerializable(typeof(BrowserStateModel))]
[JsonSerializable(typeof(BrowserCaptureModel))]
[JsonSerializable(typeof(BrowserSnapshotModel))]
[JsonSerializable(typeof(BrowserActionModel))]
[JsonSerializable(typeof(BrowserWaitModel))]
[JsonSerializable(typeof(BrowserEvaluationModel))]
[JsonSerializable(typeof(BrowserEntriesModel<BrowserConsoleEntryModel>))]
[JsonSerializable(typeof(BrowserEntriesModel<BrowserNetworkEntryModel>))]
[JsonSerializable(typeof(JsonObject))]
internal sealed partial class BrowserJsonContext : JsonSerializerContext;
