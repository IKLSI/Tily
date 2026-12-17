using System.Reflection;
using Tily.Host.Bridge;
using Xunit;

namespace Tily.Core.Tests.Bridge;

public sealed class BridgeMessageJsonTests
{
    internal static readonly Type[] MessageTypes = typeof(IBridgeMessage).Assembly.GetTypes()
        .Where(type => typeof(IBridgeMessage).IsAssignableFrom(type) && type is { IsAbstract: false, IsInterface: false })
        .ToArray();

    [Fact]
    public void GetTypeInfo_WhenBridgeMessage_ThenSourceGenerated()
    {
        var missing = MessageTypes.Where(type => !type.IsGenericTypeDefinition && !Resolves(type)).Select(type => type.Name).ToList();

        Assert.Empty(missing);
    }

    [Fact]
    public void Serialize_WhenHostMessage_ThenTypeWrittenFirst()
    {
        var json = BridgeJson.Serialize(new HostBrowserMessage(1, "create", "pane", null));

        Assert.StartsWith("""{"type":"host.browser",""", json, StringComparison.Ordinal);
    }

    [Fact]
    public void GetTypeInfo_WhenBridgeMessage_ThenTypePropertyOrderedFirst()
    {
        var misplaced = MessageTypes
            .Where(type => !type.IsGenericTypeDefinition)
            .Select(type => HostBridge.JsonOptions.GetTypeInfo(type))
            .Where(info => info.Properties.OrderBy(property => property.Order).FirstOrDefault()?.Name != "type")
            .Select(info => info.Type.Name)
            .ToList();

        Assert.Empty(misplaced);
    }

    [Fact]
    public void Properties_WhenReachableFromBridgeMessage_ThenNeverTypedObject()
    {
        var untyped = new SortedSet<string>(StringComparer.Ordinal);
        var visited = new HashSet<Type>();
        var pending = new Stack<Type>(MessageTypes);
        while (pending.TryPop(out var type))
        {
            if (!visited.Add(type) || type.Namespace?.StartsWith("Tily", StringComparison.Ordinal) != true)
            {
                continue;
            }

            foreach (var property in type.GetProperties(BindingFlags.Public | BindingFlags.Instance))
            {
                foreach (var reached in Reached(property.PropertyType))
                {
                    if (reached == typeof(object))
                    {
                        untyped.Add($"{type.Name}.{property.Name}");
                    }
                    else
                    {
                        pending.Push(reached);
                    }
                }
            }
        }

        Assert.Empty(untyped);
    }

    private static bool Resolves(Type type)
    {
        try
        {
            return HostBridge.JsonOptions.GetTypeInfo(type).Type == type;
        }
        catch (NotSupportedException)
        {
            return false;
        }
    }

    private static IEnumerable<Type> Reached(Type type)
    {
        if (type.IsGenericParameter)
        {
            return [];
        }

        if (type.IsArray)
        {
            return Reached(type.GetElementType()!);
        }

        return type.IsGenericType ? type.GetGenericArguments().SelectMany(Reached).Append(type) : [type];
    }
}
