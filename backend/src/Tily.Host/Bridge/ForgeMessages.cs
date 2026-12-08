using System.Text.Json.Serialization;
using Tily.Core.Forge;

namespace Tily.Host.Bridge;

public sealed record ForgeListedMessage(int Request, string Path, MergeRequestListModel List) : IBridgeMessage
{
    public string Type => "forge.listed";
}

public sealed record ForgeBranchListedMessage(string Path, string Branch, BranchMergeRequestsModel Result) : IBridgeMessage
{
    public string Type => "forge.branchListed";
}

public sealed record ForgeFormLoadedMessage(int Request, string Path, MergeRequestFormDataModel Form) : IBridgeMessage
{
    public string Type => "forge.formLoaded";
}

public sealed record ForgeComparedMessage(int Request, string Path, MergeRequestBranchInfoModel Branch) : IBridgeMessage
{
    public string Type => "forge.compared";
}

public sealed record ForgeCreatedMessage(int Request, string Path, string? Source, MergeRequestCreatedModel Created) : IBridgeMessage
{
    public string Type => "forge.created";
}

public sealed record ForgeUpdatedMessage(int Request, string Path, string? Source, MergeRequestUpdatedModel Updated) : IBridgeMessage
{
    public string Type => "forge.updated";
}

public sealed record ForgeFailedMessage(string Type, int Request, string Path, string? Source, string Error) : IBridgeMessage;

[JsonSerializable(typeof(ForgeFailedMessage))]
[JsonSerializable(typeof(ForgeListedMessage))]
[JsonSerializable(typeof(ForgeBranchListedMessage))]
[JsonSerializable(typeof(ForgeFormLoadedMessage))]
[JsonSerializable(typeof(ForgeComparedMessage))]
[JsonSerializable(typeof(ForgeCreatedMessage))]
[JsonSerializable(typeof(ForgeUpdatedMessage))]
public sealed partial class ForgeJsonContext : JsonSerializerContext;
