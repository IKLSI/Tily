namespace Tily.Host.Bridge;

public static class BridgeError
{
    public static IBridgeMessage Of(string? message, string? pane = null) => new ErrorMessage(pane, message);
}
